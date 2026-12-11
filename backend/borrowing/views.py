from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

class LoginThrottle(AnonRateThrottle):
    scope = 'login'
from rest_framework_simplejwt.tokens import AccessToken
from .engine import assess, emi, CAPS, RATE_BANDS, THRESHOLDS
from .models import Assessment, DemoPersona, RuleSet, LenderOffer
from .serializers import AssessmentInput, OfferInput
from .persistence import save_assessment
from .intelligence import enrich
from .models import BorrowerProfile, QuestionDefinition

User = get_user_model()

def profile(user):
    return {"id": user.pk, "name": user.first_name or user.username, "email": user.email, "isStaff": user.is_staff}

def signed_in(user):
    response = Response(profile(user))
    response.set_cookie("bc_access", str(AccessToken.for_user(user)), httponly=True,
                        secure=not settings.DEBUG, samesite="Lax", max_age=7200, path="/")
    return response

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def health(request):
    from django.db import connection, DatabaseError
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except DatabaseError:
        return Response({"status": "unavailable"}, status=503)
    return Response({"status": "ok"})

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def csrf(request):
    return Response({"csrfToken": get_token(request)})

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def register(request):
    SessionAuthentication().enforce_csrf(request)
    raw_email, raw_name = request.data.get("email"), request.data.get("name")
    if not isinstance(raw_email,str) or not isinstance(raw_name,str):
        return Response({"detail":"Enter a valid name and email."},status=400)
    email, name = raw_email.strip().lower(), raw_name.strip()
    password = request.data.get("password")
    from django.core.validators import validate_email
    try:
        validate_email(email)
        if not name or len(name) > 150 or len(email) > 150 or not isinstance(password, str) or len(password) > 128:
            raise ValidationError("Enter a name, valid email and password.")
        if "confirmPassword" in request.data and request.data["confirmPassword"] != password:
            raise ValidationError("Passwords do not match.")
        user = User(username=email, email=email, first_name=name)
        validate_password(password, user)
        with transaction.atomic():
            user.set_password(password)
            user.save()
            BorrowerProfile.objects.create(user=user, full_name=name)
    except ValidationError as e:
        return Response({"detail": " ".join(e.messages)}, status=400)
    except IntegrityError:
        return Response({"detail": "Account already exists."}, status=400)
    return signed_in(user)

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def login(request):
    SessionAuthentication().enforce_csrf(request)
    email,password=request.data.get("email"),request.data.get("password")
    if not isinstance(email,str) or not isinstance(password,str) or len(email)>150 or len(password)>128:
        return Response({"detail":"Invalid email or password."},status=401)
    user = authenticate(username=email.strip().lower(), password=password)
    if not user:
        return Response({"detail": "Invalid email or password."}, status=401)
    return signed_in(user)

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def logout(request):
    SessionAuthentication().enforce_csrf(request)
    response = Response({"ok": True})
    response.delete_cookie("bc_access", path="/", samesite="Lax")
    return response

@api_view(["GET"])
def me(request):
    return Response(profile(request.user))

def record(a):
    return {"id": a.pk, "answers": a.answers, "result": enrich(a.answers,a.result),
            "createdAt": a.created_at.isoformat(), "ruleVersion": a.rule_version}

def active_rules():
    latest = RuleSet.objects.filter(is_active=True).order_by("-version").first()
    return (latest.version, latest.caps) if latest else (1, CAPS)

def calculate(answers,version,caps):
    rule=RuleSet.objects.filter(version=version).first()
    return enrich(answers,assess(answers,caps,rule.rate_bands if rule else None,rule.thresholds if rule else None))

@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def assessments(request):
    if request.method == "GET":
        if not request.user.is_authenticated:
            return Response({"detail": "Sign in to view history."}, status=401)
        return Response([record(a) for a in Assessment.objects.filter(owner=request.user)[:100]])
    serializer = AssessmentInput(data=request.data)
    serializer.is_valid(raise_exception=True)
    answers = dict(serializer.validated_data)
    version, caps = active_rules()
    result = calculate(answers,version,caps)
    if request.user.is_authenticated:
        with transaction.atomic():
            a = save_assessment(request.user, answers, result, version)
        return Response(record(a), status=201)
    return Response({"id": None, "answers": answers, "result": result, "ruleVersion": version}, status=200)

@api_view(["GET", "DELETE"])
def assessment_detail(request, pk):
    a = get_object_or_404(Assessment, pk=pk, owner=request.user)
    if request.method == "DELETE":
        a.delete()
        return Response(status=204)
    return Response(record(a))

@api_view(["GET"])
@permission_classes([AllowAny])
def personas(request):
    return Response(list(DemoPersona.objects.filter(active=True).values("id", "name", "description", "answers")))

@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def rules(request):
    from math import isfinite
    version, caps = active_rules()
    previous = RuleSet.objects.filter(version=version).first()
    rate_bands = {**RATE_BANDS, **(previous.rate_bands if previous else {})}
    thresholds = {**THRESHOLDS, **(previous.thresholds if previous else {})}
    def payload():
        return {"version":version, "caps":caps, "rateBands":rate_bands, "thresholds":thresholds,
                "history":list(RuleSet.objects.order_by("-version").values("version","created_at")[:30])}
    if request.method == "GET":
        return Response(payload())
    if request.data.get("version") != version:
        return Response({"detail":"Rule version changed. Reload before publishing."},status=409)
    proposed = request.data.get("caps")
    bands = request.data.get("rateBands",rate_bands)
    limits = request.data.get("thresholds",thresholds)
    def number(n):
        return type(n) in (int,float) and isfinite(n)
    def pair_valid(pair):
        return isinstance(pair,list) and len(pair)==2 and all(number(n) for n in pair)
    if not isinstance(proposed,dict) or set(proposed)!=set(CAPS) or any(not pair_valid(p) or not 20<=p[0]<=p[1]-5<=75 for p in proposed.values()):
        return Response({"detail":"Invalid FOIR caps."},status=400)
    if not isinstance(bands,dict) or set(bands)!=set(RATE_BANDS) or any(not pair_valid(p) or not 0<=p[0]<=p[1]<=80 for p in bands.values()):
        return Response({"detail":"Invalid rate bands (0–80%)."},status=400)
    bounds={"safetyBuffer":(0,50),"largeLoan":(1,1e9),"collateralMultiple":(1,10),"securedLtv":(1,100),"incomeDrop":(0,90),"rateRise":(0,20),"processingFee":(0,10)}
    if not isinstance(limits,dict) or set(limits)!=set(bounds) or any(not number(limits[k]) or not lo<=limits[k]<=hi for k,(lo,hi) in bounds.items()):
        return Response({"detail":"Invalid decision thresholds."},status=400)
    try:
        with transaction.atomic():
            rule=RuleSet.objects.create(version=version+1,caps=proposed,rate_bands=bands,thresholds=limits)
    except IntegrityError:
        return Response({"detail":"Rules changed; refresh and try again."},status=409)
    version,caps,rate_bands,thresholds=rule.version,rule.caps,rule.rate_bands,rule.thresholds
    return Response(payload(),status=201)

@api_view(["GET"])
@permission_classes([IsAdminUser])
def reports(request):
    return Response({"users": User.objects.count(), "assessments": Assessment.objects.count(),
                     "personas": DemoPersona.objects.filter(active=True).count(),
                     "offers": LenderOffer.objects.count(), "questions": QuestionDefinition.objects.filter(is_active=True).count()})


@api_view(["POST"])
@permission_classes([AllowAny])
def compare_offer(request):
    serializer = OfferInput(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = dict(serializer.validated_data)
    assessment = None
    if "assessmentId" in data:
        if not request.user.is_authenticated:
            return Response({"detail": "Sign in to use a saved assessment."}, status=401)
        assessment = get_object_or_404(Assessment, pk=data["assessmentId"], owner=request.user)
        result = assessment.result
    else:
        version, caps = active_rules()
        result = calculate(data["answers"],version,caps)
    p, rate, n, fee = (data[k] for k in ("amount", "rate", "tenure", "fee"))
    actual = emi(p, rate, n)
    benchmark_rate = result["assumedRate"]
    benchmark = emi(p, benchmark_rate, n)
    terms = {k: data[k] for k in ("amount", "rate", "tenure", "fee")}
    comparison = {
        "offerEmi": round(actual, 2), "offerInterest": round(actual * n - p, 2),
        "offerTotal": round(actual * n + fee, 2),
        "benchmarkEmi": round(benchmark, 2),
        "benchmarkRate": benchmark_rate,
        "benchmarkInterest": round(benchmark * n - p, 2),
        "interestDifference": round((actual - benchmark) * n, 2),
        "safeEmi": result["safeEmi"],
        "rateBand": result["rateBand"],
        "fitsSafeEmi": actual <= result["safeEmi"],
        "disclaimer": "Same amount and tenure; benchmark is a project heuristic, not an available lender quote. Interest difference excludes fees."
    }
    if assessment:
        offer = LenderOffer.objects.create(assessment=assessment, terms=terms, comparison=comparison, offered_amount=p, offered_rate=rate, tenure_months=n, processing_fee=fee)
        return Response({"id": offer.pk, "comparison": comparison}, status=201)
    return Response({"id": None, "comparison": comparison})


@api_view(["GET"])
def saved_offers(request):
    return Response([{"id":o.pk,"assessmentId":o.assessment_id,"terms":o.terms,"comparison":o.comparison,"createdAt":o.created_at.isoformat()} for o in LenderOffer.objects.filter(assessment__owner=request.user)[:100]])

@api_view(["DELETE"])
def delete_offer(request, pk):
    get_object_or_404(LenderOffer,pk=pk,assessment__owner=request.user).delete()
    return Response(status=204)

def question_record(q):
    return {"key":q.key,"label":q.label,"help":q.help_text,"kind":q.input_type,"options":q.options if q.input_type=="select" else None,"optional":not q.is_required,"branch":q.branch_condition,"section":q.section,"active":q.is_active}

@api_view(["GET"])
@permission_classes([AllowAny])
def questions(request):
    return Response([question_record(q) for q in QuestionDefinition.objects.filter(is_active=True)])

@api_view(["GET","POST"])
@permission_classes([IsAdminUser])
def manage_questions(request):
    if request.method=="POST":
        q=get_object_or_404(QuestionDefinition,key=request.data.get("key"))
        label=request.data.get("label")
        help_text=request.data.get("help","")
        active=request.data.get("active")
        if not isinstance(label,str) or not label.strip() or len(label)>150 or not isinstance(help_text,str) or len(help_text)>500 or type(active) is not bool:
            return Response({"detail":"Invalid question wording or status."},status=400)
        if q.is_required and not active:
            return Response({"detail":"Required engine inputs cannot be disabled."},status=400)
        q.label,q.help_text,q.is_active=label.strip(),help_text,active
        q.save(update_fields=["label","help_text","is_active"])
    return Response([question_record(q) for q in QuestionDefinition.objects.all()])


@api_view(["POST"])
@permission_classes([AllowAny])
def report_pdf(request):
    from django.http import HttpResponse
    from .report import make_report
    if request.data.get("assessmentId"):
        if not request.user.is_authenticated:
            return Response({"detail":"Sign in to download saved reports."},status=401)
        a=get_object_or_404(Assessment,pk=request.data["assessmentId"],owner=request.user)
        answers,result,version=a.answers,a.result,a.rule_version
    else:
        s=AssessmentInput(data=request.data.get("answers",{}))
        s.is_valid(raise_exception=True)
        answers=dict(s.validated_data)
        version,caps=active_rules()
        result=calculate(answers,version,caps)
    response=HttpResponse(make_report(answers,result,version),content_type="application/pdf")
    response["Content-Disposition"]='attachment; filename="borrower-assessment.pdf"'
    response["Cache-Control"]="no-store"
    return response


@api_view(["GET","POST"])
@permission_classes([IsAdminUser])
def manage_personas(request):
    if request.method=="POST":
        data=request.data
        name,description,active=data.get("name"),data.get("description"),data.get("active")
        if not isinstance(name,str) or not name.strip() or len(name)>100 or not isinstance(description,str) or len(description)>300 or type(active) is not bool:
            return Response({"detail":"Enter a valid name, description and active status."},status=400)
        serializer=AssessmentInput(data=data.get("answers",{}))
        serializer.is_valid(raise_exception=True)
        values={"name":name.strip(),"description":description,"active":active,"answers":dict(serializer.validated_data)}
        try:
            with transaction.atomic():
                if data.get("id"):
                    persona=get_object_or_404(DemoPersona,pk=data["id"])
                    for key,value in values.items(): setattr(persona,key,value)
                    persona.save()
                else:
                    DemoPersona.objects.create(**values)
        except IntegrityError:
            return Response({"detail":"A demo profile with that name already exists."},status=400)
    return Response(list(DemoPersona.objects.order_by("id").values("id","name","description","answers","active")))
