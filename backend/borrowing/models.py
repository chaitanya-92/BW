from django.conf import settings
from django.db import models

class RuleSet(models.Model):
    version = models.PositiveIntegerField(unique=True)
    caps = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Rules v{self.version}"

class Assessment(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assessments")
    answers = models.JSONField()
    result = models.JSONField()
    rule_version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

class DemoPersona(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.CharField(max_length=300)
    answers = models.JSONField()
    active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class LenderOffer(models.Model):
    assessment = models.ForeignKey(Assessment, on_delete=models.CASCADE, related_name="offers")
    terms = models.JSONField()
    comparison = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
