from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(name="RuleSet", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("version", models.PositiveIntegerField(unique=True)), ("caps", models.JSONField(default=dict)),
            ("created_at", models.DateTimeField(auto_now_add=True))]),
        migrations.CreateModel(name="Assessment", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("answers", models.JSONField()), ("result", models.JSONField()),
            ("rule_version", models.PositiveIntegerField(default=1)), ("created_at", models.DateTimeField(auto_now_add=True)),
            ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="assessments", to=settings.AUTH_USER_MODEL))],
            options={"ordering": ["-created_at", "-id"]}),
        migrations.CreateModel(name="DemoPersona", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("name", models.CharField(max_length=100, unique=True)), ("description", models.CharField(max_length=300)),
            ("answers", models.JSONField()), ("active", models.BooleanField(default=True))]),
    ]
