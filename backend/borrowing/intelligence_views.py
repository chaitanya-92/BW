from math import isfinite
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .engine import assess, CAPS
from .intelligence import enrich, questions_for_lender, compare_terms
from .models import Assessment, RuleSet, OfferComparison, LoanDocument
from .offer_advisor import evaluate, grok_explain
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import throttle_classes
from rest_framework.throttling import UserRateThrottle
from .serializers import AssessmentInput
from .views import active_rules

class Source(serializers.Serializer):
    assessmentId=serializers.IntegerField(required=False,min_value=1)
    answers=AssessmentInput(required=False)
    def validate(self,data):
        if ("assessmentId" in data)==("answers" in data):
            raise serializers.ValidationError("Provide one assessment source.")
        return data

class Scenario(serializers.Serializer):
    amount=serializers.FloatField(required=False,min_value=1,max_value=1e9)
    tenure=serializers.IntegerField(required=False,min_value=1,max_value=600)
    rate=serializers.FloatField(required=False,min_value=0,max_value=100)
    incomeDrop=serializers.FloatField(default=0,min_value=0,max_value=90)
    expenseRise=serializers.FloatField(default=0,min_value=0,max_value=200)
    extraExpense=serializers.FloatField(default=0,min_value=0,max_value=1e9)
    rateRise=serializers.FloatField(default=0,min_value=0,max_value=20)
    debtReduction=serializers.FloatField(default=0,min_value=0,max_value=1e9)
    def validate(self,data):
        if any(not isfinite(v) for v in data.values()):
            raise serializers.ValidationError("Scenario values must be finite.")
        if data.get("rate",0)+data["rateRise"]>100:
            raise serializers.ValidationError("Scenario rate cannot exceed 100%.")
        return data

class SimulationInput(Source):
    scenario=Scenario()

class Terms(serializers.Serializer):
    name=serializers.CharField(max_length=80)
    rate=serializers.FloatField(min_value=0,max_value=100)
    fee=serializers.FloatField(min_value=0,max_value=1e9)
    def validate(self,data):
        if not isfinite(data["rate"]) or not isfinite(data["fee"]):
            raise serializers.ValidationError("Offer values must be finite.")
        return data

class MultiInput(Source):
    amount=serializers.FloatField(min_value=1,max_value=1e9)
    tenure=serializers.IntegerField(min_value=1,max_value=600)
    offers=Terms(many=True,min_length=2,max_length=5)
    def validate(self,data):
        data=super().validate(data)
        if not isfinite(data["amount"]) or any(o["fee"]>=data["amount"] for o in data["offers"]):
            raise serializers.ValidationError("Fees must be less than finite principal.")
        return data

class SavedMultiInput(MultiInput):
    def validate(self,data):
        if "assessmentId" in data and "answers" in data:
            raise serializers.ValidationError("Choose at most one borrower source.")
        if not isfinite(data["amount"]) or any(o["fee"]>=data["amount"] for o in data["offers"]):
            raise serializers.ValidationError("Fees must be less than finite principal.")
        return data

def source(request,data):
    if "assessmentId" in data:
        if not request.user.is_authenticated:
            from rest_framework.exceptions import NotAuthenticated
            raise NotAuthenticated()
        a=get_object_or_404(Assessment,pk=data["assessmentId"],owner=request.user)
        rule=RuleSet.objects.get(version=a.rule_version)
        return a.answers,rule, a.result
    version,_=active_rules()
    rule=RuleSet.objects.get(version=version)
    answers=dict(data["answers"])
    return answers,rule,assess(answers,rule.caps,rule.rate_bands,rule.thresholds)

@api_view(["POST"])
@permission_classes([AllowAny])
def simulate(request):
    s=SimulationInput(data=request.data)
    s.is_valid(raise_exception=True)
    data=s.validated_data
    answers,rule,historical=source(request,data)
    scenario=dict(data["scenario"])
    adjusted={**answers}
    for key in ("amount","tenure"):
        if key in scenario: adjusted[key]=scenario.pop(key)
    # Compare both sides with the same current engine and selected rule version.
    base=assess(answers,rule.caps,rule.rate_bands,rule.thresholds)
    scenario_rate=scenario.get("rate",base["assumedRate"])+scenario["rateRise"]
    if scenario_rate>100:
        return Response({"detail":"Scenario rate exceeds 100%."},status=400)
    result=assess(adjusted,rule.caps,rule.rate_bands,rule.thresholds,scenario)
    modeled={**adjusted,"emi":result["modeledExistingEmi"],"expenses":result["modeledExpenses"]}
    return Response({"baseline":enrich(answers,base),"scenario":enrich(modeled,result),"ruleVersion":rule.version,
                     "questions":questions_for_lender(answers,base),"answers":answers,
                     "disclaimer":"Illustrative scenario, not saved and not a lender quote. Historical records are unchanged."})

@api_view(["POST"])
@permission_classes([AllowAny])
def multi_offer(request):
    s=MultiInput(data=request.data)
    s.is_valid(raise_exception=True)
    data=s.validated_data
    answers,rule,base=source(request,data)
    result=evaluate(data["offers"],data["amount"],data["tenure"],base)
    result["ruleVersion"]=rule.version
    return Response(result)

class AdvisorThrottle(UserRateThrottle):
    rate="5/hour"
    scope="loan_advisor"

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@throttle_classes([AdvisorThrottle])
def explain_offers(request):
    if request.data.get("consent") is not True:
        return Response({"detail":"Confirm sending anonymous calculated comparison metrics to Grok."},status=400)
    s=MultiInput(data=request.data)
    s.is_valid(raise_exception=True)
    data=s.validated_data
    answers,rule,base=source(request,data)
    comparison=evaluate(data["offers"],data["amount"],data["tenure"],base)
    return Response(grok_explain(comparison))

def saved_row(row):
    return {"id":row.pk,"assessmentId":row.assessment_id,"createdAt":row.created_at.isoformat(),"inputs":row.inputs,"result":row.result,"ai":row.ai}

@api_view(["GET","POST"])
@permission_classes([IsAuthenticated])
def comparisons(request):
    if request.method=="GET":
        return Response([saved_row(row) for row in OfferComparison.objects.filter(owner=request.user)[:100]])
    s=SavedMultiInput(data=request.data);s.is_valid(raise_exception=True)
    data=s.validated_data
    if "assessmentId" in data or "answers" in data:
        answers,rule,base=source(request,data)
    else:
        version,_=active_rules()
        rule=RuleSet.objects.get(version=version)
        base=None
    result=evaluate(data["offers"],data["amount"],data["tenure"],base)
    result["ruleVersion"]=rule.version
    inputs={"amount":data["amount"],"tenure":data["tenure"],"offers":data["offers"],"source":"assessment" if "assessmentId" in data else "provided profile" if "answers" in data else "cost only"}
    ids=request.data.get("documentIds",[])
    if not isinstance(ids,list) or len(ids)>5 or any(type(pk) is not int or pk<1 for pk in ids):
        return Response({"detail":"Invalid document references."},status=400)
    docs=LoanDocument.objects.filter(owner=request.user,pk__in=ids).defer("content")
    inputs["documents"]=[{"id":d.pk,"name":d.name} for d in docs if d.review.get("verified")]
    row=OfferComparison.objects.create(owner=request.user,assessment_id=data.get("assessmentId"),rule_set=rule,inputs=inputs,result=result)
    return Response(saved_row(row),status=201)

@api_view(["GET","DELETE"])
@permission_classes([IsAuthenticated])
def comparison_detail(request,pk):
    row=get_object_or_404(OfferComparison,owner=request.user,pk=pk)
    if request.method=="DELETE":
        row.delete();return Response(status=204)
    return Response(saved_row(row))

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@throttle_classes([AdvisorThrottle])
def comparison_explain(request,pk):
    if request.data.get("consent") is not True:
        return Response({"detail":"Confirm sending calculated comparison metrics to Grok."},status=400)
    row=get_object_or_404(OfferComparison,owner=request.user,pk=pk)
    ai=grok_explain(row.result)
    if ai["status"]=="ok":
        row.ai=ai;row.save(update_fields=["ai"])
    return Response(ai)
