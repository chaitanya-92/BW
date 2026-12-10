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
    def has_change_permission(self, request, obj=None):
        return obj is None and super().has_change_permission(request, obj)
    def has_delete_permission(self, request, obj=None):
        return False

admin.site.register(DemoPersona)

admin.site.register(LenderOffer)
