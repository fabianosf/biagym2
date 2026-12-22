from django.urls import path
from . import views
from .webhook import HublaWebhook

urlpatterns = [
    path('hubla/webhook/', HublaWebhook.as_view()),
    path('checkout/', views.checkout),
    path('membership/', views.membership),
    path('report/', views.report),
]
