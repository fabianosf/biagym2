"""Token refresh that supports admin and student cookie pairs."""

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.views import TokenViewBase

from .jwt_cookies import (
    ADMIN_ACCESS,
    ADMIN_REFRESH,
    STUDENT_ACCESS,
    STUDENT_REFRESH,
    _clear_pair,
    _set_pair,
)
from .throttles import AuthAnonThrottle


class DualCookieTokenRefreshView(TokenViewBase):
    permission_classes = [AllowAny]
    throttle_classes = [AuthAnonThrottle]
    serializer_class = TokenRefreshSerializer

    def post(self, request, *args, **kwargs):
        data = {}
        if isinstance(request.data, dict):
            data = dict(request.data)
        cookie_kind = None
        if not data.get('refresh'):
            if request.COOKIES.get(ADMIN_REFRESH):
                data['refresh'] = request.COOKIES[ADMIN_REFRESH]
                cookie_kind = 'admin'
            elif request.COOKIES.get(STUDENT_REFRESH):
                data['refresh'] = request.COOKIES[STUDENT_REFRESH]
                cookie_kind = 'student'

        serializer = self.get_serializer(data=data)
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            return Response({'detail': 'Token inválido ou expirado.'}, status=status.HTTP_401_UNAUTHORIZED)

        access = serializer.validated_data['access']
        refresh = serializer.validated_data.get('refresh')
        body = {'access': access}
        if refresh:
            body['refresh'] = refresh
        response = Response(body, status=status.HTTP_200_OK)

        if cookie_kind == 'student':
            access_name, refresh_name = STUDENT_ACCESS, STUDENT_REFRESH
            other = (ADMIN_ACCESS, ADMIN_REFRESH)
        else:
            access_name, refresh_name = ADMIN_ACCESS, ADMIN_REFRESH
            other = (STUDENT_ACCESS, STUDENT_REFRESH)

        new_refresh = refresh or data.get('refresh')
        if new_refresh:
            _set_pair(response, access_name, refresh_name, access, new_refresh)
            _clear_pair(response, other[0], other[1])
        return response
