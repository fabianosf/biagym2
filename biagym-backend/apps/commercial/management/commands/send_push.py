from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from pywebpush import webpush
from apps.commercial.access import has_access
from apps.commercial.models import PushDevice, Incident


class Command(BaseCommand):
    help = 'Deliver one generic alert per device for all pending announcements.'

    def handle(self, **options):
        if not (settings.VAPID_PRIVATE_KEY and settings.VAPID_CONTACT):
            raise CommandError('Configure VAPID antes de enviar notificações.')
        devices = PushDevice.objects.exclude(pending_since=None).select_related('user')
        for device in devices.order_by('pending_since')[:500]:
            # Claim this alert only. Preserve newer announcements and registrations.
            pending = PushDevice.objects.filter(pk=device.pk, pending_since=device.pending_since)
            if not pending.update(pending_since=None) or not has_access(device.user):
                continue
            try:
                webpush(subscription_info={'endpoint': device.endpoint, 'keys': device.keys},
                        data='Novo aviso da Mãe Atleta', vapid_private_key=settings.VAPID_PRIVATE_KEY,
                        vapid_claims={'sub': settings.VAPID_CONTACT}, timeout=4)
            except Exception as exc:
                code = getattr(getattr(exc, 'response', None), 'status_code', 500)
                if code in (404, 410):
                    PushDevice.objects.filter(pk=device.pk, keys=device.keys).delete()
                else:
                    Incident.objects.create(area='Push', code=code or 500)
