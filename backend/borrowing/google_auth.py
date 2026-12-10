"""Google OIDC authorization-code flow; credentials never enter browser JavaScript."""
import base64
import hashlib
import secrets
from urllib.parse import urlencode, urlsplit

import requests
from google.auth.transport.requests import Request
from google.oauth2 import id_token
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core import signing
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import HttpResponseRedirect
from django.utils.crypto import constant_time_compare
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import GoogleIdentity, BorrowerProfile
from .views import LoginThrottle, signed_in

COOKIE = "bc_google_flow"
SALT = "borrowing.google.oidc.v1"

def enabled():
    uri = urlsplit(settings.GOOGLE_REDIRECT_URI)
    valid_uri = (uri.scheme == "https" or (settings.DEBUG and uri.scheme == "http" and uri.hostname in ("localhost","127.0.0.1")))
    return bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET and valid_uri and uri.netloc and not uri.username and not uri.password and uri.path == "/api/auth/google/callback" and not uri.query and not uri.fragment)

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def config(request):
    return Response({"googleEnabled":enabled()})

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def start(request):
    SessionAuthentication().enforce_csrf(request)
    if not enabled():
        return Response({"detail":"Google sign-in is not configured. Use email and password."},status=503)
    state, nonce, verifier = (secrets.token_urlsafe(32) for _ in range(3))
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    params = {"client_id":settings.GOOGLE_CLIENT_ID,"redirect_uri":settings.GOOGLE_REDIRECT_URI,"response_type":"code",
              "scope":"openid email profile","state":state,"nonce":nonce,"code_challenge":challenge,"code_challenge_method":"S256","prompt":"select_account"}
    response=Response({"url":"https://accounts.google.com/o/oauth2/v2/auth?"+urlencode(params)})
    response.set_cookie(COOKIE,signing.dumps({"state":state,"nonce":nonce,"verifier":verifier},salt=SALT),
                        max_age=600,httponly=True,secure=not settings.DEBUG,samesite="Lax",path="/api/auth/google/callback")
    return response

def redirect_error(code):
    response=HttpResponseRedirect("/login?google="+code)
    response.delete_cookie(COOKIE,path="/api/auth/google/callback",samesite="Lax")
    return response

def claims_for_code(code, flow):
    response=requests.post("https://oauth2.googleapis.com/token",data={"code":code,"client_id":settings.GOOGLE_CLIENT_ID,
        "client_secret":settings.GOOGLE_CLIENT_SECRET,"redirect_uri":settings.GOOGLE_REDIRECT_URI,
        "grant_type":"authorization_code","code_verifier":flow["verifier"]},timeout=7)
    response.raise_for_status()
    token=response.json()["id_token"]
    return id_token.verify_oauth2_token(token,Request(),settings.GOOGLE_CLIENT_ID)

def user_for_claims(claims):
    subject=claims.get("sub")
    email=claims.get("email","")
    if not isinstance(subject,str) or not subject or len(subject)>255 or claims.get("email_verified") is not True or not isinstance(email,str):
        raise ValueError("Invalid identity")
    email=email.strip().lower()
    validate_email(email)
    if len(email)>150: raise ValueError("Invalid email")
    User=get_user_model()
    with transaction.atomic():
        identity=GoogleIdentity.objects.select_related("user").filter(subject=subject).first()
        if identity:
            if not identity.user.is_active or identity.user.is_staff or identity.user.is_superuser:
                raise PermissionError("Unavailable account")
            return identity.user
        # Never grant access to an existing password or administrator account by matching email.
        if User.objects.filter(email__iexact=email).exists() or User.objects.filter(username__iexact=email).exists():
            raise PermissionError("Existing account")
        name=str(claims.get("name") or email.split("@")[0])[:150]
        user=User.objects.create_user(username=email,email=email,first_name=name,password=None)
        BorrowerProfile.objects.create(user=user,full_name=name)
        GoogleIdentity.objects.create(user=user,subject=subject)
        return user

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def callback(request):
    if not enabled(): return redirect_error("unavailable")
    if request.query_params.get("error"): return redirect_error("cancelled")
    try:
        flow=signing.loads(request.COOKIES.get(COOKIE,""),salt=SALT,max_age=600)
        if not constant_time_compare(flow["state"],request.query_params.get("state","")):
            return redirect_error("invalid")
        code=request.query_params.get("code","")
        if not code or len(code)>4096: return redirect_error("invalid")
        claims=claims_for_code(code,flow)
        if not constant_time_compare(flow["nonce"],str(claims.get("nonce",""))):
            return redirect_error("invalid")
        user=user_for_claims(claims)
    except (PermissionError,IntegrityError):
        return redirect_error("existing")
    except (Exception,):
        # Do not expose codes, tokens, provider errors or secrets.
        return redirect_error("invalid")
    response=HttpResponseRedirect("/dashboard?google=success")
    response.cookies.update(signed_in(user).cookies)
    response.delete_cookie(COOKIE,path="/api/auth/google/callback",samesite="Lax")
    return response
