from django.conf import settings
from django.db import models

class RuleSet(models.Model):
    version = models.PositiveIntegerField(unique=True)
    caps = models.JSONField(default=dict)
    rate_bands = models.JSONField(default=dict)
    thresholds = models.JSONField(default=dict)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Rules v{self.version}"

class Assessment(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assessments")
    loan_purpose = models.CharField(max_length=100, blank=True)
    product_type = models.CharField(max_length=100, blank=True)
    requested_amount = models.DecimalField(max_digits=13, decimal_places=2, default=0)
    tenure_months = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, default='completed')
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
    offered_amount = models.DecimalField(max_digits=13, decimal_places=2, default=0)
    offered_rate = models.DecimalField(max_digits=7, decimal_places=3, default=0)
    tenure_months = models.PositiveIntegerField(default=0)
    processing_fee = models.DecimalField(max_digits=13, decimal_places=2, default=0)
    terms = models.JSONField()
    comparison = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]


class BorrowerProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="borrower_profile")
    full_name = models.CharField(max_length=150, blank=True)
    age = models.PositiveIntegerField(null=True, blank=True)
    employment_type = models.CharField(max_length=30, blank=True)

class QuestionDefinition(models.Model):
    key = models.CharField(max_length=64, unique=True)
    label = models.CharField(max_length=150)
    help_text = models.CharField(max_length=500, blank=True)
    input_type = models.CharField(max_length=20, default="number")
    is_required = models.BooleanField(default=False)
    branch_condition = models.CharField(max_length=40, blank=True)
    is_active = models.BooleanField(default=True)
    options = models.JSONField(default=list)
    section = models.PositiveIntegerField(default=2)
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["section", "position", "id"]

class AssessmentAnswer(models.Model):
    assessment = models.ForeignKey(Assessment, on_delete=models.CASCADE, related_name="normalized_answers")
    question = models.ForeignKey(QuestionDefinition, on_delete=models.PROTECT)
    answer_value = models.JSONField()
    is_unknown = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["assessment", "question"], name="unique_assessment_question")]

class AssessmentResult(models.Model):
    assessment = models.OneToOneField(Assessment, on_delete=models.CASCADE, related_name="normalized_result")
    rule_set = models.ForeignKey(RuleSet, on_delete=models.PROTECT)
    verdict = models.CharField(max_length=30)
    confidence = models.CharField(max_length=20)
    safe_emi = models.DecimalField(max_digits=14, decimal_places=2)
    lender_emi = models.DecimalField(max_digits=14, decimal_places=2)
    safe_amount = models.DecimalField(max_digits=15, decimal_places=2)
    lender_amount = models.DecimalField(max_digits=15, decimal_places=2)
    rate_min = models.DecimalField(max_digits=7, decimal_places=3)
    rate_max = models.DecimalField(max_digits=7, decimal_places=3)
    stress_summary = models.JSONField(default=dict)


class GoogleIdentity(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="google_identity")
    subject = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)


class LoanDocument(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="loan_documents")
    name = models.CharField(max_length=255)
    size = models.PositiveIntegerField()
    digest = models.CharField(max_length=64)
    content = models.BinaryField()
    review = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]
        constraints = [models.UniqueConstraint(fields=["owner", "digest"], name="unique_owner_loan_pdf")]


class OfferComparison(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="offer_comparisons")
    assessment = models.ForeignKey(Assessment, null=True, blank=True, on_delete=models.SET_NULL)
    rule_set = models.ForeignKey(RuleSet, on_delete=models.PROTECT)
    inputs = models.JSONField()
    result = models.JSONField()
    ai = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
