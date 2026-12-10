from django.contrib import admin
from .models import Assessment, RuleSet, DemoPersona, LenderOffer

@admin.register(Assessment)
class AssessmentAdmin(admin.ModelAdmin):
    list_display = ("id", "owner", "rule_version", "created_at")
    readonly_fields = ("owner", "answers", "result", "rule_version", "created_at")
    def has_add_permission(self, request):
        return False

@admin.register(RuleSet)
class RuleSetAdmin(admin.ModelAdmin):
    list_display = ("version", "created_at")
    def has_add_permission(self, request):
        # Publish through the validated, version-aware staff API only.
        return False
    def has_change_permission(self, request, obj=None):
        return obj is None and super().has_change_permission(request, obj)
    def has_delete_permission(self, request, obj=None):
        return False

admin.site.register(DemoPersona)

admin.site.register(LenderOffer)

from .models import BorrowerProfile, QuestionDefinition, AssessmentAnswer, AssessmentResult

admin.site.register(BorrowerProfile)

@admin.register(QuestionDefinition)
class QuestionAdmin(admin.ModelAdmin):
    list_display=("key","label","branch_condition","is_required","is_active")
    readonly_fields=("key","input_type","is_required","branch_condition","options","section","position")
    def has_add_permission(self,request): return False
    def has_delete_permission(self,request,obj=None): return False
    def save_model(self,request,obj,form,change):
        if obj.is_required: obj.is_active=True
        super().save_model(request,obj,form,change)

class SnapshotAdmin(admin.ModelAdmin):
    def has_add_permission(self, request): return False
    def has_change_permission(self, request, obj=None): return False
    def has_delete_permission(self, request, obj=None): return False

admin.site.register(AssessmentAnswer,SnapshotAdmin)
admin.site.register(AssessmentResult,SnapshotAdmin)
