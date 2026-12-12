from math import isfinite
from rest_framework import serializers

PURPOSE_PRODUCTS = {purpose: ("Personal loan", "Loan against property", "Gold loan") for purpose in ("Personal", "Education", "Medical", "Home renovation", "Debt consolidation")}
PURPOSE_PRODUCTS["Business"] = ("Business loan", "Loan against property", "Gold loan")

class AssessmentInput(serializers.Serializer):
    purpose = serializers.ChoiceField(choices=list(PURPOSE_PRODUCTS))
    product = serializers.ChoiceField(choices=["Personal loan", "Loan against property", "Gold loan", "Business loan"])
    amount = serializers.FloatField(min_value=1, max_value=1e9)
    tenure = serializers.IntegerField(min_value=1, max_value=600)
    age = serializers.IntegerField(min_value=18, max_value=100)
    employment = serializers.ChoiceField(choices=["Salaried", "Self-employed", "Gig / informal"])
    credit = serializers.ChoiceField(choices=["Unknown", "Below 650", "650–749", "750+", "Above 750"])
    income = serializers.FloatField(min_value=1, max_value=1e9)
    emi = serializers.FloatField(min_value=0, max_value=1e9)
    expenses = serializers.FloatField(min_value=0, max_value=1e9)
    itr = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    incomeMin = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    incomeMax = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    employmentYears = serializers.FloatField(required=False, min_value=0, max_value=80)
    businessYears = serializers.FloatField(required=False, min_value=0, max_value=80)
    sources = serializers.IntegerField(required=False, min_value=1, max_value=100)
    savings = serializers.FloatField(required=False, min_value=0, max_value=120)
    upcoming = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    productivity = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    coBorrower = serializers.BooleanField(required=False, default=False)
    coIncome = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    collateral = serializers.FloatField(required=False, min_value=0, max_value=1e9)
    incomeStability = serializers.ChoiceField(required=False, choices=["Fixed","Variable","Seasonal"])
    cardUtilization = serializers.FloatField(required=False,min_value=0,max_value=100)
    dependents = serializers.IntegerField(required=False,min_value=0,max_value=50)
    offerRate = serializers.FloatField(required=False,min_value=0,max_value=100)
    offerAmount = serializers.FloatField(required=False,min_value=1,max_value=1e9)
    offerTenure = serializers.IntegerField(required=False,min_value=1,max_value=600)
    ownsCollateral = serializers.BooleanField(required=False)
    recentGigBounce = serializers.BooleanField(required=False)
    bounced = serializers.BooleanField(required=False)
    highCost = serializers.BooleanField(required=False)
    shock = serializers.BooleanField(required=False)

    def validate(self, data):
        if data["product"] not in PURPOSE_PRODUCTS[data["purpose"]]:
            raise serializers.ValidationError({"product":"Select a supported product for the chosen loan purpose."})
        for key, value in data.items():
            if isinstance(value, float) and not isfinite(value):
                raise serializers.ValidationError({key: "Enter a finite number."})
        if data["employment"] == "Self-employed" and "itr" not in data:
            raise serializers.ValidationError({"itr": "Enter documented monthly income (zero if unavailable)."})
        if data["employment"] == "Gig / informal":
            if "incomeMin" not in data or "incomeMax" not in data:
                raise serializers.ValidationError("Enter minimum and maximum monthly gig income.")
            if data["incomeMax"] < data["incomeMin"] or data["incomeMax"] <= 0:
                raise serializers.ValidationError("Enter a valid income range.")
        if data["coBorrower"] and not data.get("coIncome"):
            raise serializers.ValidationError("Enter committed co-borrower income.")
        return data


class OfferInput(serializers.Serializer):
    assessmentId = serializers.IntegerField(required=False, min_value=1)
    answers = AssessmentInput(required=False)
    amount = serializers.FloatField(min_value=1, max_value=1e9)
    rate = serializers.FloatField(min_value=0, max_value=100)
    tenure = serializers.IntegerField(min_value=1, max_value=600)
    fee = serializers.FloatField(min_value=0, max_value=1e9)

    def validate(self, data):
        if any(not isfinite(data[k]) for k in ("amount", "rate", "fee")):
            raise serializers.ValidationError("Enter finite numeric terms.")
        if data["fee"] >= data["amount"]:
            raise serializers.ValidationError({"fee": "Fee must be less than the loan amount."})
        if ("assessmentId" in data) == ("answers" in data):
            raise serializers.ValidationError("Provide a saved assessment or guest assessment inputs.")
        return data
