from drf_spectacular.utils import extend_schema
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from dj_rest_auth.views import LoginView, LogoutView

from apps.users.throttles import AuthAnonThrottle
from apps.users.csrf_views import CsrfCookieView
from apps.core.views import serve_protected_media
from apps.core.health import readiness
from apps.users.jwt_cookies import ADMIN_REFRESH, STUDENT_REFRESH, clear_student_cookies, clear_session_cookies
from apps.users.jwt_refresh import DualCookieTokenRefreshView


@method_decorator(csrf_protect, name='dispatch')
@method_decorator(ensure_csrf_cookie, name='dispatch')
class ThrottledLoginView(LoginView):
    authentication_classes = []
    throttle_classes = [AuthAnonThrottle]

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if response.status_code == 200 and isinstance(response.data, dict):
            response.data.pop('access', None)
            response.data.pop('refresh', None)
            clear_student_cookies(response)
        return response


@method_decorator(csrf_protect, name='dispatch')
class DualLogoutView(LogoutView):
    http_method_names = ['post', 'options']
    authentication_classes = []

    @extend_schema(request=None, responses=dict)
    def post(self, request, *args, **kwargs):
        for name in (ADMIN_REFRESH, STUDENT_REFRESH):
            value = request.COOKIES.get(name)
            if value:
                try:
                    RefreshToken(value).blacklist()
                except TokenError:
                    pass  # Logout should also work after expiration.
        return clear_session_cookies(Response({'detail': 'Sessão encerrada.'}))


urlpatterns = [
    path('api/health/', readiness, name='readiness'),
    path('admin/', admin.site.urls),

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    path('api/auth/csrf/', CsrfCookieView.as_view(), name='csrf-cookie'),
    path('api/auth/login/', ThrottledLoginView.as_view(), name='rest_login'),
    path('api/auth/logout/', DualLogoutView.as_view(), name='rest_logout'),
    path('api/auth/token/refresh/', DualCookieTokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/', include('dj_rest_auth.urls')),
    path('api/users/', include('apps.users.urls')),
    path('api/programs/', include('apps.programs.urls')),
    path('api/workouts/', include('apps.workouts.urls')),
    path('api/assignments/', include('apps.assignments.urls')),
    path('api/progress/', include('apps.progress.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/media/', include('apps.core.urls')),
]

if settings.DEBUG or settings.SERVE_MEDIA:
    # Authenticated media (browser sends session cookies on same-site <video>/<img>).
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve_protected_media),
    ]
