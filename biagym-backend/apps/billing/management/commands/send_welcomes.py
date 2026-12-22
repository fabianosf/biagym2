from datetime import timedelta
from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.billing.models import WhatsAppOptIn, Welcome
from apps.billing.welcome import deliver


class Command(BaseCommand):
    help = 'Processa primeiros acessos e tentativas pendentes.'

    def handle(self, **options):
        now = timezone.now()
        WhatsAppOptIn.objects.filter(accepted_at__lt=now-timedelta(days=1), used_at=None).delete()
        if not settings.HUBLA_ENABLED:
            return
        ids = Welcome.objects.filter(sandbox=settings.HUBLA_SANDBOX, status__in=['queued','sending'],
                                     next_try__lte=now).order_by('next_try').values_list('pk',flat=True)[:100]
        for pk in list(ids):
            deliver(pk)
        failed = Welcome.objects.filter(sandbox=settings.HUBLA_SANDBOX, status='failed').count()
        if failed:
            self.stderr.write(f'Primeiros acessos com falha de envio: {failed}')
