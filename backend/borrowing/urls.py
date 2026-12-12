from django.urls import path
from . import views, intelligence_views, google_auth

urlpatterns = [
    path("auth/google/config/",google_auth.config),
    path("auth/google/start/",google_auth.start),
    path("auth/google/callback/",google_auth.callback),
    path("simulate/", intelligence_views.simulate), path("offers/multi/", intelligence_views.multi_offer), path("offers/explain/", intelligence_views.explain_offers),
    path("health/", views.health), path("csrf/", views.csrf),
    path("register/", views.register), path("login/", views.login), path("logout/", views.logout), path("me/", views.me),
    path("assessments/", views.assessments), path("assessments/<int:pk>/", views.assessment_detail),
    path("offers/compare/", views.compare_offer),
    path("offers/",views.saved_offers),path("offers/<int:pk>/",views.delete_offer),
    path("report/",views.report_pdf),
    path("questions/",views.questions),path("admin/questions/",views.manage_questions),
    path("admin/personas/",views.manage_personas),
    path("personas/", views.personas), path("admin/rules/", views.rules), path("admin/reports/", views.reports),
]
