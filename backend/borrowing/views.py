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
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.tokens import AccessToken
from .engine import assess, emi, CAPS
from .models import Assessment, DemoPersona, RuleSet, LenderOffer
from .serializers import AssessmentInput, OfferInput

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
    return Response({"status": "ok"})

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def csrf(request):
    return Response({"csrfToken": get_token(request)})

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def register(request):
    SessionAuthentication().enforce_csrf(request)
    email = str(request.data.get("email", "")).strip().lower()
    name = str(request.data.get("name", "")).strip()
    password = request.data.get("password")
    from django.core.validators import validate_email
    try:
        validate_email(email)
        if not name or len(name) > 150 or len(email) > 150 or not isinstance(password, str) or len(password) > 128:
            raise ValidationError("Enter a name, valid email and password.")
        user = User(username=email, email=email, first_name=name)
        validate_password(password, user)
        with transaction.atomic():
            user.set_password(password)
            user.save()
    except ValidationError as e:
        return Response({"detail": " ".join(e.messages)}, status=400)
    except IntegrityError:
        return Response({"detail": "Account already exists."}, status=400)
    return signed_in(user)

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def login(request):
    SessionAuthentication().enforce_csrf(request)
    user = authenticate(username=str(request.data.get("email", "")).strip().lower(), password=request.data.get("password"))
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
    return {"id": a.pk, "answers": a.answers, "result": a.result,
            "createdAt": a.created_at.isoformat(), "ruleVersion": a.rule_version}

def active_rules():
    latest = RuleSet.objects.order_by("-version").first()
    return (latest.version, latest.caps) if latest else (1, CAPS)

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
    result = assess(answers, caps)
    if request.user.is_authenticated:
        a = Assessment.objects.create(owner=request.user, answers=answers, result=result, rule_version=version)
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
    version, caps = active_rules()
    if request.method == "GET":
        return Response({"version": version, "caps": caps})
    proposed = request.data.get("caps")
    if not isinstance(proposed, dict) or set(proposed) != set(CAPS):
        return Response({"detail": "Supply all three FOIR cap pairs."}, status=400)
    for pair in proposed.values():
        if not isinstance(pair, list) or len(pair) != 2 or any(type(n) not in (int, float) for n in pair) or not 20 <= pair[0] <= pair[1] - 5 <= 75:
            return Response({"detail": "Invalid FOIR thresholds."}, status=400)
    try:
        with transaction.atomic():
            rule = RuleSet.objects.create(version=version + 1, caps=proposed)
    except IntegrityError:
        return Response({"detail": "Rules changed; refresh and try again."}, status=409)
    return Response({"version": rule.version, "caps": rule.caps}, status=201)

@api_view(["GET"])
@permission_classes([IsAdminUser])
def reports(request):
    return Response({"users": User.objects.count(), "assessments": Assessment.objects.count(),
                     "personas": DemoPersona.objects.filter(active=True).count()})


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
        _, caps = active_rules()
        result = assess(data["answers"], caps)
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
        offer = LenderOffer.objects.create(assessment=assessment, terms=terms, comparison=comparison)
        return Response({"id": offer.pk, "comparison": comparison}, status=201)
    return Response({"id": None, "comparison": comparison})
