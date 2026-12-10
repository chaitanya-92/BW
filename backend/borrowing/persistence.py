from .models import Assessment, AssessmentAnswer, AssessmentResult, BorrowerProfile, QuestionDefinition, RuleSet

def save_assessment(user, answers, result, version):
    profile, _ = BorrowerProfile.objects.update_or_create(user=user, defaults={"full_name":user.first_name or user.username,"age":answers["age"],"employment_type":answers["employment"]})
    a = Assessment.objects.create(owner=user, answers=answers, result=result, rule_version=version,
        loan_purpose=answers["purpose"], product_type=answers["product"], requested_amount=answers["amount"], tenure_months=answers["tenure"])
    AssessmentAnswer.objects.bulk_create([AssessmentAnswer(assessment=a,question=q,answer_value=answers[q.key],is_unknown=answers[q.key] in ("Unknown",None)) for q in QuestionDefinition.objects.filter(key__in=answers)])
    AssessmentResult.objects.create(assessment=a,rule_set=RuleSet.objects.get(version=version),verdict=result["verdict"],confidence=result["confidence"],safe_emi=result["safeEmi"],lender_emi=result["lenderEmi"],safe_amount=result["safeAmount"],lender_amount=result["lenderAmount"],rate_min=result["rateBand"][0],rate_max=result["rateBand"][1],stress_summary={"income":result["stressIncomeSafeEmi"],"rate":result["stressRateEmi"]})
    return a
