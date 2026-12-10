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
        self.assertEqual(AssessmentResult.objects.get(assessment_id=pk).rule_set.version,saved.json()["ruleVersion"])
        self.assertTrue(BorrowerProfile.objects.filter(user=user).exists())
        report=client.post("/api/report/",{"assessmentId":pk},format="json")
        self.assertEqual(report.status_code,200)
        self.assertTrue(report.content.startswith(b"%PDF"))
        offer=client.post("/api/offers/compare/",{"assessmentId":pk,"amount":300000,"rate":12,"tenure":36,"fee":0},format="json")
        self.assertEqual(offer.status_code,201)
        self.assertEqual(len(client.get("/api/offers/").json()),1)
        self.assertEqual(client.delete("/api/offers/%s/"%offer.json()["id"]).status_code,204)
        self.assertEqual(client.get("/api/admin/questions/").status_code,403)


    def test_engine_reference_profiles(self):
        priya={**SAMPLE,"income":85000,"emi":12000,"expenses":35000,"credit":"Above 750","amount":400000,"employmentYears":3,"incomeStability":"Fixed","savings":4,"bounced":False,"cardUtilization":25,"offerRate":13.5,"offerAmount":400000,"offerTenure":36,"shock":False,"dependents":1}
        p=assess(priya)
        self.assertEqual(p["verdict"],"Borrow")
        self.assertGreater(p["safeAmount"],500000)
        self.assertEqual(p["rateBand"],[10.5,12.5])
        self.assertIn(p["confidence"],["High","Medium"])
        ravi={**SAMPLE,"employment":"Self-employed","income":130000,"itr":95000,"amount":800000,"collateral":2500000,"ownsCollateral":True,"emi":18000,"expenses":40000,"credit":"650–749"}
        self.assertEqual(assess(ravi)["normalizedIncome"],95000)
        self.assertEqual(assess(ravi)["rateBand"],[9,11])
        anita={**SAMPLE,"employment":"Gig / informal","incomeMin":22000,"incomeMax":35000,"emi":8000,"expenses":18000,"amount":150000,"highCost":True,"recentGigBounce":True,"shock":True}
        self.assertEqual(assess(anita)["verdict"],"Don't borrow")
        self.assertEqual(assess(anita)["rateBand"],[14,20])


    def test_simulation_read_only_and_stress(self):
        from .models import Assessment
        client=APIClient()
        result=client.post("/api/simulate/",{"answers":SAMPLE,"scenario":{"incomeDrop":30,"expenseRise":20,"rateRise":2}},format="json")
        self.assertEqual(result.status_code,200)
        body=result.json()
        self.assertLess(body["scenario"]["safeEmi"],body["baseline"]["safeEmi"])
        self.assertGreater(body["scenario"]["requestedEmi"],body["baseline"]["requestedEmi"])
        self.assertEqual(body["baseline"]["readiness"]["coverage"],80)
        self.assertEqual(Assessment.objects.count(),0)
        self.assertEqual(client.post("/api/simulate/",{"answers":SAMPLE,"scenario":{"incomeDrop":100}},format="json").status_code,400)

    def test_multi_offer_and_ownership(self):
        client=APIClient()
        body={"answers":SAMPLE,"amount":300000,"tenure":36,"offers":[{"name":"A","rate":10,"fee":0},{"name":"B","rate":15,"fee":5000}]}
        response=client.post("/api/offers/multi/",body,format="json")
        self.assertEqual(response.status_code,200)
        self.assertLess(response.json()["offers"][0]["total"],response.json()["offers"][1]["total"])
        self.assertEqual(response.json()["offers"][0]["apr"],10)
        self.assertGreater(response.json()["offers"][1]["apr"],15)
        user=get_user_model().objects.create_user(username="sim-owner")
        client.force_authenticate(user=user)
        pk=client.post("/api/assessments/",SAMPLE,format="json").json()["id"]
        other=get_user_model().objects.create_user(username="sim-other")
        client.force_authenticate(user=other)
        self.assertEqual(client.post("/api/simulate/",{"assessmentId":pk,"scenario":{}},format="json").status_code,404)


    def test_persona_admin_permissions(self):
        client=APIClient()
        user=get_user_model().objects.create_user(username="not-staff")
        client.force_authenticate(user=user)
        self.assertEqual(client.get("/api/admin/personas/").status_code,403)
        user.is_staff=True
        user.save()
        created=client.post("/api/admin/personas/",{"name":"Fictional test","description":"Test only","answers":SAMPLE,"active":True},format="json")
        self.assertEqual(created.status_code,200)
        persona=next(p for p in created.json() if p["name"]=="Fictional test")
        self.assertEqual(client.post("/api/admin/personas/",{**persona,"active":False},format="json").status_code,200)
        self.assertFalse(any(p["name"]=="Fictional test" for p in client.get("/api/personas/").json()))


    def test_publish_rule_versions_preserves_history(self):
        client=APIClient()
        user=get_user_model().objects.create_user(username="rules-staff",is_staff=True)
        client.force_authenticate(user=user)
        old=client.post("/api/assessments/",SAMPLE,format="json").json()
        config=client.get("/api/admin/rules/").json()
        config["thresholds"]["safetyBuffer"]=25
        config["rateBands"]["unknown"]=[11,15]
        published=client.post("/api/admin/rules/",config,format="json")
        self.assertEqual(published.status_code,201)
        self.assertEqual(client.post("/api/admin/rules/",config,format="json").status_code,409)
        new=client.post("/api/assessments/",SAMPLE,format="json").json()
        self.assertEqual(new["result"]["rateBand"],[11,15])
        self.assertEqual(new["ruleVersion"],old["ruleVersion"]+1)
        self.assertEqual(client.get("/api/assessments/%s/"%old["id"]).json()["result"]["rateBand"],old["result"]["rateBand"])

    def test_cookie_csrf_and_sign_in(self):
        from django.core.cache import cache
        cache.clear()
        client=APIClient(enforce_csrf_checks=True)
        body={"email":"fictional@example.com","name":"Fictional borrower","password":"A-strong-demo-pass-92!"}
        self.assertEqual(client.post("/api/register/",body,format="json").status_code,403)
        token=client.get("/api/csrf/").json()["csrfToken"]
        self.assertEqual(client.post("/api/register/",body,format="json",HTTP_X_CSRFTOKEN=token).status_code,200)
        self.assertTrue(client.cookies["bc_access"]["httponly"])
        self.assertEqual(client.get("/api/me/").status_code,200)
        self.assertEqual(client.post("/api/assessments/",SAMPLE,format="json").status_code,403)
        self.assertEqual(client.post("/api/logout/",{},format="json",HTTP_X_CSRFTOKEN=token).status_code,200)
        self.assertEqual(client.get("/api/me/").status_code,401)
        self.assertEqual(client.post("/api/login/",{"email":body["email"],"password":"incorrect"},format="json",HTTP_X_CSRFTOKEN=token).status_code,401)
        self.assertEqual(client.post("/api/login/",body,format="json",HTTP_X_CSRFTOKEN=token).status_code,200)
        cache.clear()
