from django.test import SimpleTestCase
from unittest.mock import patch
from .offer_advisor import evaluate, grok_explain

class OfferAdvisorTests(SimpleTestCase):
    def test_rank_and_targets(self):
        offers=[{"name":"A","rate":12,"fee":3000},{"name":"B","rate":10,"fee":0}]
        result=evaluate(offers,300000,36,{"safeEmi":16000,"rateBand":[10.5,14.5]})
        self.assertEqual(result["bestOfferId"],2)
        self.assertEqual(result["offers"][1]["negotiation"]["targetRate"],10)
        self.assertGreater(result["offers"][1]["negotiation"]["potentialSavings"],0)
    def test_no_fit_and_distress(self):
        offers=[{"name":"A","rate":12,"fee":0},{"name":"B","rate":10,"fee":0}]
        for base in [{"safeEmi":100},{"safeEmi":20000,"explanation":{"distressOverride":True}}]:
            self.assertIsNone(evaluate(offers,300000,36,base)["bestOfferId"])
    @patch.dict("os.environ",{"XAI_API_KEY":""})
    def test_missing_api_key(self):
        self.assertEqual(grok_explain({})["status"],"not_configured")
