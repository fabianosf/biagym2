import logging
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator as tokens
from django.contrib.auth.forms import SetPasswordForm
from django.core.mail import send_mail
from django.db import transaction
from rest_framework import serializers as s
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.users.models import User, AccessCode
from django.utils import timezone
from apps.billing.access import valid_invoices, courtesy
from apps.users.throttles import AuthAnonThrottle


class ResetRequest(s.Serializer):
    email = s.EmailField()


class Confirmation(s.Serializer):
    uid = s.UUIDField()
    token = s.CharField(max_length=128)
    password = s.CharField(max_length=256, trim_whitespace=False)


class Recovery(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthAnonThrottle]

    def post(self, request):
        users = User.objects.filter(is_active=True, status="active")
        if "token" in request.data:
            form = Confirmation(data=request.data)
            form.is_valid(raise_exception=True)
            values = form.validated_data
            with transaction.atomic():
                user = users.select_for_update().filter(pk=values["uid"]).first()
                if not user or not tokens.check_token(user, values["token"]):
                    raise s.ValidationError("Link inválido ou expirado.")
                reset = SetPasswordForm(
                    user,
                    {k: values["password"] for k in ("new_password1", "new_password2")},
                )
                if not reset.is_valid():
                    raise s.ValidationError(reset.errors)
                if user.must_set_password and user.role == 'student':
                    user.access_code = None
                    AccessCode.objects.filter(user=user, is_used=False).update(is_used=True, used_at=timezone.now())
                user.must_set_password = False
                reset.save()
            return Response({"ok": True})
        if not settings.DEBUG and not settings.WEB_ORIGIN.startswith("https://"):
            return Response(
                {"detail": "Recuperação indisponível. Configure WEB_ORIGIN."},
                status=503,
            )
        form = ResetRequest(data=request.data)
        form.is_valid(raise_exception=True)
        user = users.filter(email__iexact=form.validated_data["email"]).first()
        if user and (user.has_usable_password() or (settings.HUBLA_ENABLED and user.must_set_password and (valid_invoices().filter(subscription__user=user).exists() or courtesy(user)))):
            link = f"{settings.WEB_ORIGIN}/aluno/recuperar#uid={user.pk}&token={tokens.make_token(user)}"
            try:
                send_mail(
                    "Mãe Atleta • Redefinir senha",
                    f"Use o link em até 30 minutos. Se não solicitou, ignore.\n{link}",
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                )
            except Exception:
                logging.getLogger(__name__).error(
                    "Falha no envio de recuperação de senha"
                )
        return Response({"ok": True})
