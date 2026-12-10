from rest_framework.authentication import SessionAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication

class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            return super().authenticate(request)
        raw = request.COOKIES.get("bc_access")
        if not raw:
            return None
        token = self.get_validated_token(raw)
        user = self.get_user(token)
        SessionAuthentication().enforce_csrf(request)
        return user, token
