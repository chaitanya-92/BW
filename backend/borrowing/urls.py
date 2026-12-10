from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health), path("csrf/", views.csrf),
    path("register/", views.register), path("login/", views.login), path("logout/", views.logout), path("me/", views.me),
    path("assessments/", views.assessments), path("assessments/<int:pk>/", views.assessment_detail),
    path("personas/", views.personas), path("admin/rules/", views.rules), path("admin/reports/", views.reports),
]
