from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("borrowing", "0002_demo_personas")]
    operations = [
        migrations.CreateModel(
            name="LenderOffer",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("terms", models.JSONField()),
                ("comparison", models.JSONField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("assessment", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="offers", to="borrowing.assessment")),
            ],
            options={"ordering": ["-created_at", "-id"]},
        ),
    ]
