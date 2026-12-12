"""Private PDF library. Bounded PostgreSQL bytea storage for this educational deployment."""
import hashlib
import json
from django.contrib.auth import get_user_model
from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils.http import content_disposition_header
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import LoanDocument

MAX_SIZE=5*1024*1024

class Review(serializers.Serializer):
    text=serializers.CharField(max_length=100000,allow_blank=True,default="")
    rows=serializers.ListField(child=serializers.DictField(child=serializers.CharField(max_length=500,allow_blank=True)),max_length=10,default=list)
    terms=serializers.DictField(child=serializers.CharField(max_length=100,allow_blank=True),default=dict)
    status=serializers.ChoiceField(choices=["ready","error"],default="ready")
    error=serializers.CharField(max_length=500,allow_blank=True,default="")
    verified=serializers.BooleanField(default=False)

def meta(doc):
    return {"id":doc.pk,"name":doc.name,"size":doc.size,"createdAt":doc.created_at.isoformat(),**doc.review}

@api_view(["GET","POST"])
@permission_classes([IsAuthenticated])
def documents(request):
    if request.method=="GET":
        return Response([meta(d) for d in LoanDocument.objects.filter(owner=request.user).defer("content")])
    file=request.FILES.get("file")
    if not file or file.size>MAX_SIZE or not file.name.lower().endswith(".pdf"):
        return Response({"detail":"Select a PDF of 5 MB or less."},status=400)
    content=file.read(MAX_SIZE+1)
    if len(content)>MAX_SIZE or not content.startswith(b"%PDF-"):
        return Response({"detail":"Invalid PDF file."},status=400)
    try:
        raw=json.loads(request.data.get("review","{}"))
    except (ValueError,TypeError):
        return Response({"detail":"Invalid review."},status=400)
    s=Review(data=raw);s.is_valid(raise_exception=True)
    digest=hashlib.sha256(content).hexdigest()
    with transaction.atomic():
        get_user_model().objects.select_for_update().get(pk=request.user.pk)
        existing=LoanDocument.objects.filter(owner=request.user,digest=digest).defer("content").first()
        if existing:
            return Response({"detail":"This PDF is already saved in your library."},status=409)
        if LoanDocument.objects.filter(owner=request.user).count()>=5:
            return Response({"detail":"Your library holds up to five PDFs. Remove an old document first."},status=400)
        doc=LoanDocument.objects.create(owner=request.user,name=file.name[:255],size=len(content),digest=digest,content=content,review=dict(s.validated_data))
    return Response(meta(doc),status=201)

@api_view(["GET","POST","DELETE"])
@permission_classes([IsAuthenticated])
def document(request,pk):
    doc=get_object_or_404(LoanDocument.objects.filter(owner=request.user).defer("content"),pk=pk)
    if request.method=="DELETE":
        doc.delete()
        return Response(status=204)
    if request.method=="POST":
        s=Review(data=request.data);s.is_valid(raise_exception=True)
        doc.review=dict(s.validated_data);doc.save(update_fields=["review","updated_at"])
    return Response(meta(doc))

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def download(request,pk):
    doc=get_object_or_404(LoanDocument,pk=pk,owner=request.user)
    response=HttpResponse(bytes(doc.content),content_type="application/pdf")
    response["Content-Disposition"]=content_disposition_header(True,doc.name)
    response["Cache-Control"]="private, no-store"
    response["X-Content-Type-Options"]="nosniff"
    return response

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def clear_documents(request):
    LoanDocument.objects.filter(owner=request.user).delete()
    return Response(status=204)
