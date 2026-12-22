from django.conf import settings
from django.utils import timezone
from django.db.models import F, Q
from rest_framework.exceptions import PermissionDenied
from .models import Invoice


def valid_invoices():
    now = timezone.now()
    return Invoice.objects.filter(
        subscription__sandbox=settings.HUBLA_SANDBOX,
        status='paid', paid_at__lte=now, paid_until__gt=now,
        subscription__user__is_active=True, subscription__user__status='active',
    ).filter(Q(subscription__revoked_at=None) | Q(paid_at__gt=F('subscription__revoked_at')))


def require_subscription(user):
    if settings.HUBLA_ENABLED and user.is_authenticated and user.role != 'admin':
        if not valid_invoices().filter(subscription__user=user).exists() and not courtesy(user):
            raise PermissionDenied({'detail': 'Assinatura mensal necessária.', 'code': 'subscription_required'})


class PaidContent:
    def check_permissions(self, request):
        super().check_permissions(request)
        require_subscription(request.user)


def courtesy(user):
    if user.role != 'student' or not user.is_active or user.status != 'active':
        return None
    return user.courtesies.filter(sandbox=settings.HUBLA_SANDBOX, revoked_at=None,
                                   until__gt=timezone.now()).order_by('-until').first()
