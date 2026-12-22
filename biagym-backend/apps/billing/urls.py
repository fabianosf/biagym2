from django.urls import path
from . import views, invitations
from .webhook import HublaWebhook

urlpatterns = [
    path("whatsapp/", invitations.opt_in),
    path("invitations/<uuid:pk>/", invitations.invitations),
    path('hubla/webhook/', HublaWebhook.as_view()),
    path('checkout/', views.checkout),
    path('membership/', views.membership),
    path('report/', views.report),
]
