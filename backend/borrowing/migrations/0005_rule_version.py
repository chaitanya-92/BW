import json
from django.db import migrations

def seed(apps,schema_editor):
    Q=apps.get_model("borrowing","QuestionDefinition")
    R=apps.get_model("borrowing","RuleSet")
    for i,(key,label,kind,options,branch) in enumerate(json.loads("[[\"incomeStability\",\"Income stability\",\"select\",[\"Fixed\",\"Variable\",\"Seasonal\"],\"Salaried\"],[\"cardUtilization\",\"Credit card utilization (%)\",\"number\",[],\"\"],[\"dependents\",\"Number of dependents\",\"number\",[],\"\"],[\"offerRate\",\"Existing lender offer rate (%)\",\"number\",[],\"\"],[\"offerAmount\",\"Existing lender offer amount (INR)\",\"number\",[],\"\"],[\"offerTenure\",\"Existing offer tenure (months)\",\"number\",[],\"\"],[\"ownsCollateral\",\"Own unencumbered collateral?\",\"select\",[\"true\",\"false\"],\"Self-employed\"],[\"recentGigBounce\",\"Bounced payment in last 6 months?\",\"select\",[\"true\",\"false\"],\"Gig / informal\"]]")):
        Q.objects.get_or_create(key=key,defaults={"label":label,"help_text":"Optional information improves assessment completeness.","input_type":kind,"options":options,"branch_condition":branch,"is_required":False,"section":2,"position":100+i})
    latest=R.objects.order_by("-version").first()
    if latest:
        R.objects.create(version=latest.version+1,caps=latest.caps,rate_bands={"secured":[9,11],"prime":[10.5,12.5],"unknown":[10.5,14.5],"salaried":[12,16],"self":[12,16],"gig":[14,20]},thresholds={"safetyBuffer":10,"largeLoan":500000,"collateralMultiple":2,"securedLtv":40,"incomeDrop":15,"rateRise":2,"processingFee":1})

class Migration(migrations.Migration):
    dependencies=[("borrowing","0004_normalize")]
    operations=[migrations.RunPython(seed,migrations.RunPython.noop)]
