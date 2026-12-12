from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [("borrowing", "0006_google_identity"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(name="LoanDocument", fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("name",models.CharField(max_length=255)),("size",models.PositiveIntegerField()),
            ("digest",models.CharField(max_length=64)),("content",models.BinaryField()),
            ("review",models.JSONField(default=dict)),("created_at",models.DateTimeField(auto_now_add=True)),
            ("updated_at",models.DateTimeField(auto_now=True)),
            ("owner",models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name="loan_documents",to=settings.AUTH_USER_MODEL)),
        ],options={"ordering":["id"]}),
        migrations.AddConstraint(model_name="loandocument",constraint=models.UniqueConstraint(fields=("owner","digest"),name="unique_owner_loan_pdf")),
        migrations.CreateModel(name="OfferComparison",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("inputs",models.JSONField()),("result",models.JSONField()),("ai",models.JSONField(default=dict)),
            ("created_at",models.DateTimeField(auto_now_add=True)),
            ("owner",models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name="offer_comparisons",to=settings.AUTH_USER_MODEL)),
            ("assessment",models.ForeignKey(blank=True,null=True,on_delete=django.db.models.deletion.SET_NULL,to="borrowing.assessment")),
            ("rule_set",models.ForeignKey(on_delete=django.db.models.deletion.PROTECT,to="borrowing.ruleset")),
        ],options={"ordering":["-created_at","-id"]}),
    ]
