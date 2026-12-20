from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from .webhook import HublaWebhook

router = DefaultRouter()
router.register('content', views.ContentViewSet, basename='commercial-content')
urlpatterns = [
    path('config/', views.public_config), path('membership/', views.membership),
    path('register/', views.register), path('recover/', views.recover), path('reset/', views.reset),
    path('hubla/webhook/', HublaWebhook.as_view()), path('wellness/', views.wellness),
    path('privacy/export/', views.privacy_export),
    path('subscribers/', views.subscribers), path('broadcast/', views.broadcast),
    path('', include(router.urls)),
]
