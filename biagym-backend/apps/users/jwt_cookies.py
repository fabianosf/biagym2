"""JWT session cookies (httpOnly) with separate names for admin vs student."""

from django.conf import settings
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

ADMIN_ACCESS = 'biagym-access'
ADMIN_REFRESH = 'biagym-refresh'
STUDENT_ACCESS = 'biagym-student-access'
STUDENT_REFRESH = 'biagym-student-refresh'


def _cookie_kwargs():
    rest = getattr(settings, 'REST_AUTH', {})
    return {
        'httponly': rest.get('JWT_AUTH_HTTPONLY', True),
        'secure': rest.get('JWT_AUTH_SECURE', not settings.DEBUG),
        'samesite': rest.get('JWT_AUTH_SAMESITE', 'Lax'),
        'domain': rest.get('JWT_AUTH_COOKIE_DOMAIN'),
        'path': '/',
    }


def _set_pair(response, access_name, refresh_name, access, refresh):
    kw = _cookie_kwargs()
    max_age_access = int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())
    max_age_refresh = int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds())
    response.set_cookie(access_name, str(access), max_age=max_age_access, **kw)
    response.set_cookie(refresh_name, str(refresh), max_age=max_age_refresh, **kw)


def _clear_pair(response, access_name, refresh_name):
    kw = _cookie_kwargs()
    response.delete_cookie(access_name, path=kw['path'], domain=kw['domain'], samesite=kw['samesite'])
    response.delete_cookie(refresh_name, path=kw['path'], domain=kw['domain'], samesite=kw['samesite'])


def build_session_response(user):
    from .serializers import UserSerializer

    refresh = RefreshToken.for_user(user)
    access = refresh.access_token
    payload = {'user': UserSerializer(user).data}
    response = Response(payload)

    role = getattr(user, 'role', None)
    if role == 'student':
        _set_pair(response, STUDENT_ACCESS, STUDENT_REFRESH, access, refresh)
        _clear_pair(response, ADMIN_ACCESS, ADMIN_REFRESH)
    else:
        _set_pair(response, ADMIN_ACCESS, ADMIN_REFRESH, access, refresh)
        _clear_pair(response, STUDENT_ACCESS, STUDENT_REFRESH)
    return response


def clear_session_cookies(response):
    _clear_pair(response, ADMIN_ACCESS, ADMIN_REFRESH)
    _clear_pair(response, STUDENT_ACCESS, STUDENT_REFRESH)
    return response


def clear_student_cookies(response):
    _clear_pair(response, STUDENT_ACCESS, STUDENT_REFRESH)
    return response


class DualJWTCookieAuthentication(JWTAuthentication):
    """Accept admin or student access cookie (and Authorization header)."""

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if user.status != user.Status.ACTIVE or user.must_set_password:
            raise AuthenticationFailed('Conta pendente ou inativa.')
        return user

    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            return super().authenticate(request)

        for cookie_name in (ADMIN_ACCESS, STUDENT_ACCESS):
            raw = request.COOKIES.get(cookie_name)
            if not raw:
                continue
            try:
                validated = self.get_validated_token(raw)
                user = self.get_user(validated)
                SessionAuthentication().enforce_csrf(request)
                return user, validated
            except (InvalidToken, TokenError):
                continue
        return None
