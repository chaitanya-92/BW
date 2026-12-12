"""Explainable educational indicators and scenario analysis; no external credit data."""
from math import expm1, log1p
from .engine import emi

def readiness(answers, result):
    income = result["normalizedIncome"]
    debt = answers["emi"]
    expenses = answers["expenses"]
    safe = result["safeEmi"]
    requested = result["requestedEmi"]
    def clamp(value):
        return round(max(0, min(100, value)))
    factors = [
        {"label":"Existing debt burden","weight":25,"score":clamp(100*(1-debt/max(income*.5,1))),"detail":"Existing EMIs relative to 50% of modeled monthly income."},
        {"label":"Essential expense headroom","weight":25,"score":clamp(100*(income-expenses-debt)/max(income*.5,1)),"detail":"Remaining income before the proposed loan, relative to half of monthly income."},
        {"label":"Proposed EMI fit","weight":30,"score":clamp(100*safe/max(requested,1)),"detail":"Modeled safe monthly EMI divided by the proposed EMI, capped at 100."},
        {"label":"Emergency reserve","weight":20,"score":clamp(100*answers["savings"]/6) if answers.get("savings") is not None else None,"detail":"Reported months of savings relative to six months; unknown is not scored."},
    ]
    known = sum(f["weight"] for f in factors if f["score"] is not None)
    score = round(sum(f["score"]*f["weight"] for f in factors if f["score"] is not None)/known)
    distress = bool(result.get("explanation",{}).get("distressOverride") or ((answers.get("bounced") or answers.get("recentGigBounce")) and answers.get("highCost") and answers.get("shock")))
    return {"score":score,"coverage":known,"factors":factors,"distress":distress,
            "label":"Distress flagged" if distress else "Higher modeled readiness" if score>=75 else "Moderate modeled readiness" if score>=50 else "Lower modeled readiness",
            "disclaimer":"Unvalidated educational index, not a credit score, approval prediction or financial recommendation. Missing inputs reduce coverage."}

def enrich(answers, result):
    return {**result, "readiness":readiness(answers,result)}

def questions_for_lender(answers, result):
    questions = ["Can you provide the written key terms, annual rate, APR and full repayment schedule?",
                 "Which processing, insurance, late payment and prepayment charges apply?",
                 "Is the rate fixed or floating, and how will a change affect EMI or tenure?"]
    if result["requestedEmi"] > result["safeEmi"]:
        questions.append("Can you illustrate a smaller principal or different tenure, including the total interest, without increasing my modeled EMI ceiling?")
    if result["product"] == "Loan against property":
        questions.append("What collateral valuation, enforcement, release and title-document conditions apply?")
    if answers["employment"] != "Salaried":
        questions.append("Which income documents and variability assumptions are used for this offer?")
    if answers["credit"] == "Unknown":
        questions.append("How is the rate determined when my credit information is unavailable?")
    if result.get("explanation",{}).get("distressOverride"):
        questions.append("What hardship, restructuring or repayment-assistance options are available without taking on new debt?")
    return questions

def offer_apr(amount, rate, tenure, fee):
    if fee == 0:
        return round(rate, 2)
    payment=emi(amount,rate,tenure)
    net=amount-fee
    def pv(monthly):
        return payment * -expm1(-tenure*log1p(monthly))/monthly
    low=0.0
    high=max(1.0,payment/net)
    for _ in range(80):
        mid=(low+high)/2
        if pv(mid)>net: low=mid
        else: high=mid
    return round((low+high)*600,2)

def compare_terms(offers, amount, tenure, baseline=None):
    rows=[]
    for offer in offers:
        rate,fee=offer["rate"],offer["fee"]
        payment=emi(amount,rate,tenure)
        rows.append({"name":offer["name"],"rate":rate,"apr":offer_apr(amount,rate,tenure,fee),"fee":fee,"emi":round(payment,2),
                     "interest":round(payment*tenure-amount,2),"total":round(payment*tenure+fee,2),
                     "fitsSafeEmi":None if baseline is None else payment<=baseline["safeEmi"] and not baseline.get("explanation",{}).get("distressOverride",False)})
    return rows
