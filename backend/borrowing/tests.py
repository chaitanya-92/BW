from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from .engine import assess, emi

SAMPLE = {"purpose": "Personal", "product": "Personal loan", "amount": 300000, "tenure": 36,
          "age": 25, "employment": "Salaried", "credit": "Unknown", "income": 55000,
          "emi": 6000, "expenses": 22000}

class EngineTests(TestCase):
    def test_emi(self):
        self.assertAlmostEqual(emi(300000, 12, 36), 9964.29, places=1)
        self.assertEqual(emi(120000, 0, 12), 10000)
    def test_distress(self):
        result = assess({**SAMPLE, "bounced": True, "highCost": True, "shock": True})
        self.assertEqual(result["verdict"], "Don't borrow")
        self.assertEqual(result["recommendedAmount"], 0)
    def test_unknown_score(self):
        self.assertEqual(assess(SAMPLE)["rateBand"], [10.5, 14.5])
    def test_buffer(self):
        self.assertEqual(assess(SAMPLE)["safeEmi"], 16000)

class ApiTests(TestCase):
    def test_guest_and_validation(self):
        client = APIClient()
        self.assertEqual(client.post("/api/assessments/", SAMPLE, format="json").status_code, 200)
        self.assertEqual(client.post("/api/assessments/", {**SAMPLE, "amount": -1}, format="json").status_code, 400)
    def test_ownership(self):
        user = get_user_model().objects.create_user(username="first", password="test-secret")
        other = get_user_model().objects.create_user(username="second", password="test-secret")
        client = APIClient()
        client.force_authenticate(user=user)
        saved = client.post("/api/assessments/", SAMPLE, format="json")
        self.assertEqual(saved.status_code, 201)
        client.force_authenticate(user=other)
        self.assertEqual(client.get("/api/assessments/").json(), [])
        self.assertEqual(client.get(f"/api/assessments/{saved.json()['id']}/").status_code, 404)
        self.assertEqual(client.get("/api/admin/reports/").status_code, 403)


    def test_offer_comparison(self):
        client = APIClient()
        response = client.post("/api/offers/compare/", {"answers": SAMPLE, "amount": 300000,
                              "rate": 20, "tenure": 36, "fee": 3000}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertGreater(response.json()["comparison"]["interestDifference"], 0)
        response = client.post("/api/offers/compare/", {"answers": SAMPLE, "amount": 100,
                              "rate": 20, "tenure": 36, "fee": 100}, format="json")
        self.assertEqual(response.status_code, 400)


    def test_normalized_records_and_pdf(self):
        from .models import AssessmentAnswer, AssessmentResult, BorrowerProfile
        user=get_user_model().objects.create_user(username="normalized")
        client=APIClient()
        client.force_authenticate(user=user)
        saved=client.post("/api/assessments/",SAMPLE,format="json")
        self.assertEqual(saved.status_code,201)
        pk=saved.json()["id"]
        self.assertTrue(AssessmentAnswer.objects.filter(assessment_id=pk).exists())
        self.assertEqual(AssessmentResult.objects.get(assessment_id=pk).rule_set.version,1)
        self.assertTrue(BorrowerProfile.objects.filter(user=user).exists())
        report=client.post("/api/report/",{"assessmentId":pk},format="json")
        self.assertEqual(report.status_code,200)
        self.assertTrue(report.content.startswith(b"%PDF"))
        offer=client.post("/api/offers/compare/",{"assessmentId":pk,"amount":300000,"rate":12,"tenure":36,"fee":0},format="json")
        self.assertEqual(offer.status_code,201)
        self.assertEqual(len(client.get("/api/offers/").json()),1)
        self.assertEqual(client.delete("/api/offers/%s/"%offer.json()["id"]).status_code,204)
        self.assertEqual(client.get("/api/admin/questions/").status_code,403)
