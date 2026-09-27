"""JWT session cookies (httpOnly) shared by admin and student logins."""

from dj_rest_auth.jwt_auth import set_jwt_cookies, unset_jwt_cookies
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import UserSerializer


def build_session_response(user, *, include_tokens_in_body=False):
    refresh = RefreshToken.for_user(user)
    access = refresh.access_token
    payload = {'user': UserSerializer(user).data}
    if include_tokens_in_body:
        payload['access'] = str(access)
        payload['refresh'] = str(refresh)
    response = Response(payload)
    set_jwt_cookies(response, access, refresh)
    return response


def clear_session_cookies(response):
    unset_jwt_cookies(response)
    return response
