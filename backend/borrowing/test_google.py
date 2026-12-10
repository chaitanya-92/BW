from unittest.mock import patch
from urllib.parse import urlsplit, parse_qs
from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from .models import GoogleIdentity

@override_settings(GOOGLE_CLIENT_ID="test-client",GOOGLE_CLIENT_SECRET="test-secret",GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/google/callback",DEBUG=True)
class GoogleFlowTests(TestCase):
    def setUp(self):
        self.client=APIClient(enforce_csrf_checks=True)
        from django.core.cache import cache
        cache.clear()
    def start(self):
        token=self.client.get("/api/csrf/").json()["csrfToken"]
        response=self.client.post("/api/auth/google/start/",{},format="json",HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code,200)
        self.assertTrue(response.cookies["bc_google_flow"]["httponly"])
        return {k:v[0] for k,v in parse_qs(urlsplit(response.json()["url"]).query).items()}
    def test_success_and_repeat(self):
        for _ in range(2):
            flow=self.start()
            self.assertEqual(flow["code_challenge_method"],"S256")
            with patch("borrowing.google_auth.claims_for_code",return_value={"sub":"stable-subject","email":"google@example.com","email_verified":True,"nonce":flow["nonce"],"name":"Google Demo"}):
                response=self.client.get("/api/auth/google/callback/",{"state":flow["state"],"code":"test"})
            self.assertEqual(response["Location"],"/dashboard?google=success")
            self.assertTrue(response.cookies["bc_access"]["httponly"])
            self.assertEqual(self.client.get("/api/me/").status_code,200)
        self.assertEqual(GoogleIdentity.objects.count(),1)
        self.assertFalse(GoogleIdentity.objects.get().user.has_usable_password())
    def test_wrong_state_and_nonce(self):
        flow=self.start()
        with patch("borrowing.google_auth.claims_for_code") as verify:
            result=self.client.get("/api/auth/google/callback/",{"state":"wrong","code":"test"})
            verify.assert_not_called()
        self.assertEqual(result["Location"],"/login?google=invalid")
        flow=self.start()
        with patch("borrowing.google_auth.claims_for_code",return_value={"nonce":"wrong"}):
            result=self.client.get("/api/auth/google/callback/",{"state":flow["state"],"code":"test"})
        self.assertEqual(result["Location"],"/login?google=invalid")
        self.assertEqual(GoogleIdentity.objects.count(),0)
    def test_no_automatic_email_linking(self):
        get_user_model().objects.create_user(username="existing@example.com",email="existing@example.com",password="test-secret",is_staff=True)
        flow=self.start()
        with patch("borrowing.google_auth.claims_for_code",return_value={"sub":"other","email":"existing@example.com","email_verified":True,"nonce":flow["nonce"]}):
            result=self.client.get("/api/auth/google/callback/",{"state":flow["state"],"code":"test"})
        self.assertEqual(result["Location"],"/login?google=existing")
        self.assertEqual(GoogleIdentity.objects.count(),0)
        self.assertNotIn("bc_access",result.cookies)
    @override_settings(GOOGLE_CLIENT_ID="")
    def test_disabled(self):
        self.assertFalse(self.client.get("/api/auth/google/config/").json()["googleEnabled"])
