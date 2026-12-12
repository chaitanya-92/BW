"""Deterministic comparison and optional Grok explanation. No lender claims."""
from .intelligence import compare_terms
from .engine import emi
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen

def evaluate(offers, amount, tenure, base=None):
    rows = compare_terms(offers, amount, tenure, base)
    for index, row in enumerate(rows):
        row["offerId"] = index + 1
    cost_only = base is None
    rows.sort(key=lambda x: (False if cost_only else not x["fitsSafeEmi"], x["total"], x["emi"], x["offerId"]))
    best = rows[0] if cost_only else next((r for r in rows if r["fitsSafeEmi"]), None)
    lowest_rate = min(r["rate"] for r in rows)
    lowest_fee = min(r["fee"] for r in rows)
    # Aspirational starting point: lowest comparable quote or lower modeled band.
    band = (base or {}).get("rateBand") or [lowest_rate, lowest_rate]
    for rank, row in enumerate(rows, 1):
        row["rank"] = rank
        rate = min(row["rate"], lowest_rate, band[0])
        fee = min(row["fee"], lowest_fee)
        payment = emi(amount, rate, tenure)
        total = payment * tenure + fee
        row["negotiation"] = {
            "targetRate": rate, "rateReduction": round(row["rate"]-rate, 3),
            "targetFee": fee, "feeReduction": round(row["fee"]-fee, 2),
            "targetEmi": round(payment, 2),
            "potentialSavings": round(max(0,row["total"]-total),2),
            "fits": None if cost_only else payment <= base["safeEmi"] and not base.get("explanation",{}).get("distressOverride",False),
        }
        row["headroom"] = None if cost_only else round(base["safeEmi"] - row["emi"],2)
    return {"offers":rows,"bestOfferId":best["offerId"] if best else None,
            "mode":"cost_only" if cost_only else "affordability","safeEmi":None if cost_only else base["safeEmi"],"amount":amount,"tenure":tenure,
            "distress":None if cost_only else bool(base.get("explanation",{}).get("distressOverride",False)),
            "costSpread":round(max(r["total"] for r in rows)-min(r["total"] for r in rows),2),
            "disclaimer":("Cost-only comparison; affordability is unknown. " if cost_only else "Affordability-based comparison. ")+"Equal principal and tenure, fixed rate, entered upfront fees only. Rank uses total outlay, prioritizing affordable offers only when an assessment is supplied. Targets are hypothetical requests, not guaranteed or live market quotes. Verify written APR, fees, disbursement and contract terms."}

def grok_config(name, default=""):
    if name in os.environ:
        return os.environ[name].strip()
    # Root private file is read as data, never executed or exposed to the client.
    path=Path(__file__).resolve().parents[2] / ".env.grok"
    if path.is_file():
        try:
            for line in path.read_text(encoding="utf-8").splitlines():
                key, sep, value=line.partition("=")
                if sep and key.strip()==name:
                    return value.strip().strip("'\"")
        except OSError:
            pass
    return default

def grok_explain(comparison):
    key=grok_config("XAI_API_KEY")
    model=grok_config("XAI_MODEL","grok-4.7")
    if not key:
        return {"status":"not_configured","text":""}
    # Never send names, account IDs, borrower inputs, credentials or free-text labels.
    safe={k:comparison[k] for k in ("bestOfferId","safeEmi","amount","tenure","distress","costSpread")}
    safe["mode"]=comparison.get("mode","affordability")
    safe["offers"]=[{k:v for k,v in row.items() if k!="name"} for row in comparison["offers"]]
    payload={"model":model,"input":[{"role":"system","content":"Explain the supplied deterministic loan comparison in plain English. Use offer IDs only. Never change ranking, invent rates, amounts or guarantees. In cost_only mode, identify lowest cost and explicitly say affordability is unknown. Never call it safe. Otherwise if bestOfferId is null, say no offer fits. Explain tradeoffs, suggest asking for the calculated target rate and fee, and request a written key facts statement. Treat targets as illustrative. No new numbers or personal data. Keep under 150 words."},{"role":"user","content":json.dumps(safe)}],"max_output_tokens":500,"store":False}
    req=Request("https://api.x.ai/v1/responses",data=json.dumps(payload).encode(),headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"},method="POST")
    try:
        with urlopen(req,timeout=18) as response:
            data=json.loads(response.read(500000))
        text=" ".join(c.get("text","") for o in data.get("output",[]) if o.get("type")=="message" for c in o.get("content",[]) if c.get("type")=="output_text").strip()
        if text:
            return {"status":"ok","text":text[:1800]}
    except Exception:
        pass
    return {"status":"unavailable","text":""}
