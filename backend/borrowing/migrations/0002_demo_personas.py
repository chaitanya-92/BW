from django.db import migrations


def seed(apps, schema_editor):
    Persona = apps.get_model("borrowing", "DemoPersona")
    base = {"purpose": "Personal", "product": "Personal loan", "age": 28,
            "credit": "Unknown", "amount": 300000, "tenure": 36, "income": 55000,
            "emi": 6000, "expenses": 22000, "employment": "Salaried",
            "employmentYears": 3, "savings": 4, "bounced": False, "highCost": False, "shock": False}
    rows = [
        ("Salaried engineer", "Stable income and existing EMI.", base),
        ("Self-employed trader", "Documented income and variable earnings.", {**base, "employment": "Self-employed", "income": 70000, "itr": 52000, "businessYears": 5, "amount": 500000, "tenure": 48}),
        ("Gig worker", "Variable income and multiple sources.", {**base, "employment": "Gig / informal", "income": 32000, "incomeMin": 24000, "incomeMax": 40000, "sources": 2, "emi": 2500, "expenses": 19000, "amount": 100000, "tenure": 24}),
        ("Distressed borrower", "Illustrates the three-signal distress override.", {**base, "bounced": True, "highCost": True, "shock": True}),
    ]
    for name, description, answers in rows:
        Persona.objects.get_or_create(name=name, defaults={"description": description, "answers": answers})


class Migration(migrations.Migration):
    dependencies = [("borrowing", "0001_initial")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
