from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from dj_rest_auth.views import LoginView

from apps.users.throttles import AuthAnonThrottle
from apps.users.csrf_views import CsrfCookieView


@method_decorator(ensure_csrf_cookie, name='dispatch')
class ThrottledLoginView(LoginView):
    throttle_classes = [AuthAnonThrottle]

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if response.status_code == 200 and isinstance(response.data, dict):
            response.data.pop('access', None)
            response.data.pop('refresh', None)
        return response


urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    path('api/auth/csrf/', CsrfCookieView.as_view(), name='csrf-cookie'),
    path('api/auth/login/', ThrottledLoginView.as_view(), name='rest_login'),
    path('api/auth/', include('dj_rest_auth.urls')),
    path('api/users/', include('apps.users.urls')),
    path('api/programs/', include('apps.programs.urls')),
    path('api/workouts/', include('apps.workouts.urls')),
    path('api/assignments/', include('apps.assignments.urls')),
    path('api/progress/', include('apps.progress.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/media/', include('apps.core.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif settings.SERVE_MEDIA:
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
    ]
