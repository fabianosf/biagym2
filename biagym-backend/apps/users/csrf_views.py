from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


@method_decorator(ensure_csrf_cookie, name='dispatch')
class CsrfCookieView(APIView):
    """Sets the csrftoken cookie for SPA clients using cookie JWT auth."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        from django.middleware.csrf import get_token
        from rest_framework.exceptions import AuthenticationFailed
        from .jwt_cookies import DualJWTCookieAuthentication, ADMIN_REFRESH, STUDENT_REFRESH


        try:
            auth = DualJWTCookieAuthentication().authenticate(request)
        except AuthenticationFailed:
            auth = None
        user = auth[0] if auth else None
        if user and (user.status != 'active' or user.must_set_password):
            user = None
        return Response({
            'detail': 'ok', 'csrf': get_token(request),
            'user': {
                'id': str(user.pk), 'role': user.role, 'status': user.status,
                'email': user.email, 'first_name': user.first_name, 'last_name': user.last_name,
                'avatar_url': user.avatar_url, 'created_at': user.created_at,
            } if user else None,
            'can_refresh': bool(request.COOKIES.get(ADMIN_REFRESH) or request.COOKIES.get(STUDENT_REFRESH)),
        })
