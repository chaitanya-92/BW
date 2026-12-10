"""Python migration of the original Borrower-Copilot rule engine.
All rate bands and caps are project heuristics, not actual lender offers.
"""
from math import expm1, log1p

CAPS = {"Salaried": [40, 55], "Self-employed": [35, 50], "Gig / informal": [30, 40]}

def emi(principal, rate, months):
    r = rate / 1200
    return principal / months if r == 0 else principal * r / -expm1(-months * log1p(r))

def apr(principal, rate, months, fee_percent=1):
    payment = emi(principal, rate, months)
    low, high = 0, 1000
    for _ in range(80):
        mid = (low + high) / 2
        r = mid / 1200
        pv = payment * -expm1(-months * log1p(r)) / r
        if pv > principal * (1 - fee_percent / 100):
            low = mid
        else:
            high = mid
    return round((low + high) / 2, 2)

RATE_BANDS = {"secured":[9,11],"prime":[10.5,12.5],"unknown":[10.5,14.5],"salaried":[12,16],"self":[12,16],"gig":[14,20]}
THRESHOLDS = {"safetyBuffer":10,"largeLoan":500000,"collateralMultiple":2,"securedLtv":40,"incomeDrop":15,"rateRise":2,"processingFee":1}

def assess(a, caps=None, rate_bands=None, thresholds=None, scenario=None):
    scenario = scenario or {}
    rate_bands = {**RATE_BANDS, **(rate_bands or {})}
    thresholds = {**THRESHOLDS, **(thresholds or {})}
    caps = caps or CAPS
    employment, amount, months = a["employment"], a["amount"], a["tenure"]
    income = a["income"]
    if employment == "Self-employed":
        income = a.get("itr") or income
    elif employment == "Gig / informal":
        income = (a["incomeMin"] + a["incomeMax"]) / 2
    if a.get("coBorrower"):
        income += a.get("coIncome", 0)
    income *= 1 - scenario.get("incomeDrop", 0) / 100
    collateral = a.get("collateral", 0)
    product = a["product"]
    if a.get("ownsCollateral", collateral > 0) and collateral >= amount * thresholds["collateralMultiple"] and amount > thresholds["largeLoan"]:
        product = "Loan against property"
    secured = product == "Loan against property" and collateral > 0 and amount / collateral * 100 <= thresholds["securedLtv"]
    if secured:
        band = rate_bands["secured"]
    elif employment == "Salaried":
        band = rate_bands["unknown"] if a["credit"] == "Unknown" else rate_bands["prime"] if a["credit"] in ("750+", "Above 750") else rate_bands["salaried"]
    else:
        band = rate_bands["self"] if employment == "Self-employed" else rate_bands["gig"]
    rate = scenario.get("rate", sum(band) / 2) + scenario.get("rateRise", 0)
    safe_cap, lender_cap = caps[employment]
    savings = a.get("savings")
    if savings is not None:
        safe_cap += 2 if savings >= 6 else -3 if savings < 2 else 0
    if a.get("productivity", 0) > 0:
        safe_cap += 2
    safe_cap = max(20, min(safe_cap, lender_cap - 5))
    debt = max(0, a["emi"] - scenario.get("debtReduction", 0))
    expenses = a["expenses"] * (1 + scenario.get("expenseRise", 0) / 100) + scenario.get("extraExpense", 0)
    def capacity(net, adjusted=True):
        foir = max(0, net * (safe_cap if adjusted else caps[employment][0]) / 100 - debt - (a.get("upcoming", 0) / 12 if adjusted else 0))
        cash = max(0, net * (1 - thresholds["safetyBuffer"]/100) - expenses - debt)
        return min(foir, cash)
    safe = capacity(income)
    lender = max(0, income * lender_cap / 100 - debt)
    payment = emi(amount, rate, months)
    factor = emi(1, rate, months)
    distress = bool((a.get("bounced") is True or a.get("recentGigBounce") is True) and a.get("highCost") is True and a.get("shock") is True)
    if distress:
        verdict, reason = "Don't borrow", "Recent bounced payment, high-cost debt and income shock are all present."
    elif payment <= safe:
        verdict, reason = "Borrow", "Requested EMI fits the configured safe ceiling."
    elif payment <= lender:
        verdict, reason = "Borrow less", "Requested EMI exceeds the safe ceiling but fits the indicative lender ceiling."
    else:
        verdict, reason = "Don't borrow", "Requested EMI exceeds the indicative lender ceiling."
    common = ["credit","savings","bounced","cardUtilization","upcoming","offerRate","offerAmount","offerTenure","shock","dependents"]
    branch = {"Salaried":["employmentYears","incomeStability"],"Self-employed":["businessYears","income","ownsCollateral","collateral","productivity"],"Gig / informal":["sources","highCost","recentGigBounce"]}[employment]
    optional = common + branch
    known_fields = [k for k in optional if k in a and a[k] is not None and a[k] != "Unknown"]
    missing_fields = [k for k in optional if k not in known_fields]
    ratio = len(known_fields) / len(optional)
    confidence = "High" if ratio >= .8 and len(missing_fields) <= 2 else "Medium" if ratio >= .4 else "Low"
    if a["credit"] == "Unknown" and confidence == "High":
        confidence = "Medium"
    foir_headroom = max(0, income * safe_cap / 100 - debt - a.get("upcoming", 0) / 12)
    cash_headroom = max(0, income * (1 - thresholds["safetyBuffer"]/100) - expenses - debt)
    return {
        "explanation": {"foirHeadroom": round(foir_headroom,2), "cashFlowHeadroom": round(cash_headroom,2), "safetyBuffer": round(income*thresholds["safetyBuffer"]/100,2), "residualAfterEmi": round(income-expenses-debt-payment,2), "distressOverride": distress, "limitingFactor": "FOIR" if foir_headroom < cash_headroom else "Cash flow" if cash_headroom < foir_headroom else "Both"},
        "verdict": verdict, "reason": reason, "confidence": confidence,
        "confidenceDetail":{"known":known_fields,"missing":missing_fields,"completeness":round(ratio*100)},
        "assumptions": thresholds,
        "normalizedIncome": round(income, 2), "product": product,
        "modeledExpenses": round(expenses, 2), "modeledExistingEmi": round(debt, 2),
        "requestedEmi": round(payment, 2), "safeEmi": round(safe, 2), "lenderEmi": round(lender, 2),
        "safeAmount": int(safe / factor), "lenderAmount": int(lender / factor),
        "recommendedAmount": 0 if distress else min(int(amount), int(safe / factor)),
        "rateBand": band, "aprBand": [apr(amount, x, months, thresholds["processingFee"]) for x in band],
        "assumedRate": rate, "processingFeePercent": thresholds["processingFee"],
        "currentFoir": round(debt / income * 100, 2),
        "foir": round((debt + payment) / income * 100, 2),
        "safeFoir": safe_cap, "lenderFoir": lender_cap,
        "stressIncomeSafeEmi": round(capacity(income * (1-thresholds["incomeDrop"]/100), False), 2),
        "stressRateEmi": round(emi(amount, rate + thresholds["rateRise"], months), 2),
        "tenures": [{"months": n, "emi": round(emi(amount, rate, n), 2),
                     "interest": round(emi(amount, rate, n) * n - amount, 2),
                     "safeAmount": int(safe / emi(1, rate, n))} for n in (12, 24, 36, 48, 60)],
        "negotiation": ["Ask for the written interest rate and APR.", "Request all fees and prepayment conditions.",
                        "Compare the EMI with the safe ceiling; do not treat eligibility as affordability."],
        "disclaimer": "Educational estimate using configured project assumptions. Not a loan approval or lender quote.",
    }
