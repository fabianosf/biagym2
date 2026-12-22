from datetime import timedelta
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from apps.billing.access import valid_invoices
from apps.notifications.models import Notification


class Command(BaseCommand):
    help = 'Notifica no app uma vez nos três dias anteriores ao fim da vigência.'

    def handle(self, **options):
        if not settings.HUBLA_ENABLED:
            return
        active = valid_invoices()
        for row in active.filter(reminded=False, paid_until__lte=timezone.now()+timedelta(days=3)).select_related('subscription'):
            with transaction.atomic():
                user_id = row.subscription.user_id
                if active.filter(subscription__user_id=user_id, paid_until__gt=row.paid_until).exists():
                    continue
                if active.filter(pk=row.pk, reminded=False).update(reminded=True):
                    Notification.objects.create(user_id=user_id, title='Seu período pago está terminando',
                        message='Acesso até '+timezone.localtime(row.paid_until).strftime('%d/%m/%Y às %H:%M')+
                                '. Confira a renovação em Minha assinatura.')
