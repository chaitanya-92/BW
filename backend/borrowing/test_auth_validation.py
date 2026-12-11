from django.test import TestCase
from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APIClient

class AuthValidationTests(TestCase):
    def test_registration_rejects_invalid_types_and_mismatched_passwords(self):
        cache.clear()
        c=APIClient(enforce_csrf_checks=True)
        token=c.get("/api/csrf/").json()["csrfToken"]
        data={"name":"Demo Borrower","email":"test@example.com","password":"Strong-example-92!","confirmPassword":"wrong"}
        for body in (data,{**data,"name":None},{**data,"email":123}):
            self.assertEqual(c.post("/api/register/",body,format="json",HTTP_X_CSRFTOKEN=token).status_code,400)
        self.assertFalse(get_user_model().objects.filter(username=data["email"]).exists())
        data["confirmPassword"]=data["password"]
        self.assertEqual(c.post("/api/register/",data,format="json",HTTP_X_CSRFTOKEN=token).status_code,200)
        cache.clear()
