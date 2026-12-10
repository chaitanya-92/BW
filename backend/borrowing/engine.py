"""Python migration of the original Borrower-Copilot rule engine.
All rate bands and caps are project heuristics, not actual lender offers.
"""
from math import expm1, log1p

CAPS = {"Salaried": [40, 55], "Self-employed": [35, 50], "Gig / informal": [30, 40]}

def emi(principal, rate, months):
    r = rate / 1200
    return principal / months if r == 0 else principal * r / -expm1(-months * log1p(r))

def apr(principal, rate, months):
    payment = emi(principal, rate, months)
    low, high = 0, 1000
    for _ in range(80):
        mid = (low + high) / 2
        r = mid / 1200
        pv = payment * -expm1(-months * log1p(r)) / r
        if pv > principal * .99:
            low = mid
        else:
            high = mid
    return round((low + high) / 2, 2)

def assess(a, caps=None):
    caps = caps or CAPS
    employment, amount, months = a["employment"], a["amount"], a["tenure"]
    income = a["income"]
    if employment == "Self-employed":
        income = a.get("itr") or income
    elif employment == "Gig / informal":
        income = (a["incomeMin"] + a["incomeMax"]) / 2
    if a.get("coBorrower"):
        income += a.get("coIncome", 0)
    collateral = a.get("collateral", 0)
    product = a["product"]
    if collateral >= amount * 2 and amount > 500000:
        product = "Loan against property"
    secured = product == "Loan against property" and collateral > 0 and amount / collateral <= .4
    if secured:
        band = [9, 11]
    elif employment == "Salaried":
        band = [10.5, 14.5] if a["credit"] == "Unknown" else [10.5, 12.5] if a["credit"] in ("750+", "Above 750") else [12, 16]
    else:
        band = [12, 16] if employment == "Self-employed" else [14, 20]
    rate = sum(band) / 2
    safe_cap, lender_cap = caps[employment]
    savings = a.get("savings")
    if savings is not None:
        safe_cap += 2 if savings >= 6 else -3 if savings < 2 else 0
    if a.get("productivity", 0) > 0:
        safe_cap += 2
    safe_cap = max(20, min(safe_cap, lender_cap - 5))
    debt, expenses = a["emi"], a["expenses"]
    def capacity(net, adjusted=True):
        foir = max(0, net * (safe_cap if adjusted else caps[employment][0]) / 100 - debt - (a.get("upcoming", 0) / 12 if adjusted else 0))
        cash = max(0, net * .9 - expenses - debt)
        return min(foir, cash)
    safe = capacity(income)
    lender = max(0, income * lender_cap / 100 - debt)
    payment = emi(amount, rate, months)
    factor = emi(1, rate, months)
    distress = all(a.get(k) is True for k in ("bounced", "highCost", "shock"))
    if distress:
        verdict, reason = "Don't borrow", "Recent bounced payment, high-cost debt and income shock are all present."
    elif payment <= safe:
        verdict, reason = "Borrow", "Requested EMI fits the configured safe ceiling."
    elif payment <= lender:
        verdict, reason = "Borrow less", "Requested EMI exceeds the safe ceiling but fits the indicative lender ceiling."
    else:
        verdict, reason = "Don't borrow", "Requested EMI exceeds the indicative lender ceiling."
    optional = ["credit", "savings", "upcoming", "bounced", "highCost", "shock", "collateral", "productivity", "coIncome"]
    known = sum(k in a and a[k] != "Unknown" for k in optional)
    confidence = "High" if known / len(optional) >= .8 else "Medium" if known / len(optional) >= .4 else "Low"
    if a["credit"] == "Unknown" and confidence == "High":
        confidence = "Medium"
    foir_headroom = max(0, income * safe_cap / 100 - debt - a.get("upcoming", 0) / 12)
    cash_headroom = max(0, income * .9 - expenses - debt)
    return {
        "explanation": {"foirHeadroom": round(foir_headroom,2), "cashFlowHeadroom": round(cash_headroom,2), "safetyBuffer": round(income*.1,2), "residualAfterEmi": round(income-expenses-debt-payment,2), "distressOverride": distress, "limitingFactor": "FOIR" if foir_headroom < cash_headroom else "Cash flow" if cash_headroom < foir_headroom else "Both"},
        "verdict": verdict, "reason": reason, "confidence": confidence,
        "normalizedIncome": round(income, 2), "product": product,
        "requestedEmi": round(payment, 2), "safeEmi": round(safe, 2), "lenderEmi": round(lender, 2),
        "safeAmount": int(safe / factor), "lenderAmount": int(lender / factor),
        "recommendedAmount": 0 if distress else min(int(amount), int(safe / factor)),
        "rateBand": band, "aprBand": [apr(amount, x, months) for x in band],
        "assumedRate": rate, "processingFeePercent": 1,
        "foir": round((debt + payment) / income * 100, 2),
        "safeFoir": safe_cap, "lenderFoir": lender_cap,
        "stressIncomeSafeEmi": round(capacity(income * .85, False), 2),
        "stressRateEmi": round(emi(amount, rate + 2, months), 2),
        "tenures": [{"months": n, "emi": round(emi(amount, rate, n), 2),
                     "interest": round(emi(amount, rate, n) * n - amount, 2),
                     "safeAmount": int(safe / emi(1, rate, n))} for n in (12, 24, 36, 48, 60)],
        "negotiation": ["Ask for the written interest rate and APR.", "Request all fees and prepayment conditions.",
                        "Compare the EMI with the safe ceiling; do not treat eligibility as affordability."],
        "disclaimer": "Educational estimate using configured project assumptions. Not a loan approval or lender quote.",
    }
