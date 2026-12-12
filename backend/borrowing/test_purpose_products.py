from django.test import SimpleTestCase
from .serializers import AssessmentInput
from .tests import SAMPLE

class PurposeProductsTests(SimpleTestCase):
    def test_incompatible_product(self):
        serializer=AssessmentInput(data={**SAMPLE,"purpose":"Education","product":"Business loan"})
        self.assertFalse(serializer.is_valid())
        self.assertIn("product",serializer.errors)

    def test_supported_business_product(self):
        serializer=AssessmentInput(data={**SAMPLE,"purpose":"Business","product":"Business loan"})
        self.assertTrue(serializer.is_valid(),serializer.errors)

    def test_education_alternative(self):
        serializer=AssessmentInput(data={**SAMPLE,"purpose":"Education","product":"Personal loan"})
        self.assertTrue(serializer.is_valid(),serializer.errors)
