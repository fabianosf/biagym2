from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from dj_rest_auth.views import LoginView
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.contrib.auth import logout as django_logout

from apps.users.throttles import AuthAnonThrottle
from apps.users.csrf_views import CsrfCookieView
from apps.core.views import serve_protected_media
from apps.users.jwt_cookies import clear_student_cookies, clear_session_cookies, STUDENT_REFRESH, ADMIN_REFRESH
from apps.users.jwt_refresh import DualCookieTokenRefreshView


@method_decorator(ensure_csrf_cookie, name='dispatch')
class ThrottledLoginView(LoginView):
    throttle_classes = [AuthAnonThrottle]

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if response.status_code == 200 and isinstance(response.data, dict):
            response.data.pop('access', None)
            response.data.pop('refresh', None)
            clear_student_cookies(response)
        return response


class DualLogoutView(APIView):
    # Even an expired access token must not prevent clearing the browser session.
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        from rest_framework_simplejwt.tokens import RefreshToken
        from rest_framework_simplejwt.exceptions import TokenError
        from rest_framework.authentication import SessionAuthentication
        SessionAuthentication().enforce_csrf(request)
        for name in (STUDENT_REFRESH, ADMIN_REFRESH):
            raw = request.COOKIES.get(name)
            if raw:
                try:
                    RefreshToken(raw).blacklist()
                except TokenError:
                    pass
        django_logout(request._request)
        response = Response({"detail": "Sessão encerrada."})
        clear_session_cookies(response)
        return response


urlpatterns = [
    *([] if settings.ADMIN_TOTP_KEYS else [path('admin/', admin.site.urls)]),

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
    path('api/commercial/', include('apps.commercial.urls')),
]

if settings.DEBUG and not settings.COMMERCIAL_MODE:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif settings.SERVE_MEDIA or settings.COMMERCIAL_MODE:
    # Authenticated media (browser sends session cookies on same-site <video>/<img>).
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve_protected_media),
    ]
