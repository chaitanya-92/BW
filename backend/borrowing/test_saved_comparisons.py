from django.test import TestCase
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from unittest.mock import patch
import json
from .tests import SAMPLE
from .models import LoanDocument, OfferComparison

class StoredLoanTests(TestCase):
    def setUp(self):
        self.user=get_user_model().objects.create_user(username="loan-owner")
        self.other=get_user_model().objects.create_user(username="loan-other")
        self.client=APIClient()
        self.client.force_authenticate(user=self.user)

    def test_documents_private_and_persistent(self):
        content=b"%PDF-1.4\nfictional fixture\n%%EOF"
        review={"status":"ready","text":"fictional","terms":{"amount":"450000","tenure":"36","rate":"12","fee":"0","name":"Demo B"}}
        def upload():
            return self.client.post("/api/documents/",{"file":SimpleUploadedFile("offer.pdf",content,content_type="application/pdf"),"review":json.dumps(review)},format="multipart")
        response=upload()
        self.assertEqual(response.status_code,201,response.data)
        pk=response.json()["id"]
        self.assertEqual(upload().status_code,409)
        self.assertEqual(len(self.client.get("/api/documents/").json()),1)
        self.assertEqual(self.client.get(f"/api/documents/{pk}/download/").content,content)
        self.assertEqual(self.client.post(f"/api/documents/{pk}/",{**review,"verified":True},format="json").status_code,200)
        self.client.force_authenticate(user=self.other)
        self.assertEqual(self.client.get("/api/documents/").json(),[])
        self.assertEqual(self.client.get(f"/api/documents/{pk}/download/").status_code,404)
        self.assertEqual(self.client.delete(f"/api/documents/{pk}/").status_code,404)
        self.client.force_authenticate(user=self.user)
        self.assertTrue(self.client.get("/api/documents/").json()[0]["verified"])
        self.assertEqual(self.client.delete("/api/documents/clear/").status_code,204)
        self.assertFalse(LoanDocument.objects.exists())

    def test_comparison_snapshot_and_ai_ownership(self):
        offers=[{"name":"A","rate":11.5,"fee":6000},{"name":"B","rate":12,"fee":0},{"name":"C","rate":18,"fee":8000}]
        response=self.client.post("/api/comparisons/",{"answers":SAMPLE,"amount":450000,"tenure":36,"offers":offers},format="json")
        self.assertEqual(response.status_code,201,response.data)
        row=response.json();pk=row["id"]
        self.assertEqual(row["result"]["bestOfferId"],2)
        self.assertEqual(row["result"]["offers"][0]["name"],"B")
        self.assertEqual(self.client.get(f"/api/comparisons/{pk}/").json()["result"],row["result"])
        self.assertEqual(self.client.post(f"/api/comparisons/{pk}/explain/",{},format="json").status_code,400)
        with patch("borrowing.intelligence_views.grok_explain",return_value={"status":"ok","text":"Offer 2 has the lowest modeled affordable cost."}) as mock:
            self.assertEqual(self.client.post(f"/api/comparisons/{pk}/explain/",{"consent":True},format="json").status_code,200)
            mock.assert_called_once_with(row["result"])
        self.assertEqual(self.client.get(f"/api/comparisons/{pk}/").json()["ai"]["status"],"ok")
        self.client.force_authenticate(user=self.other)
        self.assertEqual(self.client.get("/api/comparisons/").json(),[])
        self.assertEqual(self.client.get(f"/api/comparisons/{pk}/").status_code,404)
        self.assertEqual(self.client.delete(f"/api/comparisons/{pk}/").status_code,404)
        self.client.force_authenticate(user=self.user)
        self.assertEqual(self.client.delete(f"/api/comparisons/{pk}/").status_code,204)
        self.assertFalse(OfferComparison.objects.exists())

    def test_cost_only_without_assessment(self):
        offers=[{"name":"A","rate":11.5,"fee":6000},{"name":"B","rate":12,"fee":0}]
        response=self.client.post("/api/comparisons/",{"amount":450000,"tenure":36,"offers":offers},format="json")
        self.assertEqual(response.status_code,201,response.data)
        row=response.json()
        self.assertEqual(row["result"]["mode"],"cost_only")
        self.assertEqual(row["result"]["bestOfferId"],2)
        self.assertIsNone(row["result"]["safeEmi"])
        self.assertIsNone(row["result"]["offers"][0]["fitsSafeEmi"])
        self.assertIsNone(row["result"]["offers"][0]["negotiation"]["fits"])
        self.assertIsNone(row["assessmentId"])
        self.assertEqual(self.client.get(f'/api/comparisons/{row["id"]}/').json()["result"],row["result"])
