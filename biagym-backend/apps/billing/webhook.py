"""Hubla v2: process only explicitly configured monthly products, no raw PII ledger."""
import calendar
import secrets
from apps.assignments.models import StudentAssignment
from apps.programs.models import Program
from apps.notifications.models import Notification
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .accounts import get_or_create_student, send_password_link
from .models import Subscription, Invoice, WebhookReceipt

INVOICE_EVENTS = {'invoice.created', 'invoice.payment_succeeded', 'invoice.refunded', 'invoice.payment_failed',
                  'invoice.expired', 'invoice.status_updated'}
SUB_EVENTS = {'subscription.created', 'subscription.activated', 'subscription.deactivated',
              'subscription.expiring', 'subscription.renewal_disabled', 'subscription.renewal_enabled',
              'subscription.expired', 'customer.member_added', 'customer.member_removed'}
REVOKE_STATES = {'chargeback', 'disputed', 'canceled'}


def required_id(value):
    if not isinstance(value, str) or not value or len(value) > 128:
        raise serializers.ValidationError('Identificador Hubla inválido.')
    return value


def date(value):
    try:
        result = parse_datetime(value) if isinstance(value, str) else None
    except ValueError:
        result = None
    if not result or timezone.is_naive(result) or not 2000 <= result.year <= 2099:
        raise serializers.ValidationError('Data Hubla inválida.')
    return result


def version(value):
    if type(value) is not int or not 0 < value < 2**63:
        raise serializers.ValidationError('Versão Hubla inválida.')
    return value


def next_month(dt):
    year, month = (dt.year + 1, 1) if dt.month == 12 else (dt.year, dt.month + 1)
    return dt.replace(year=year, month=month, day=min(dt.day, calendar.monthrange(year, month)[1]))


def object_value(value):
    if not isinstance(value, dict):
        raise serializers.ValidationError('Payload Hubla inválido.')
    return value


@transaction.atomic
def process(payload, key):
    kind = payload.get('type')
    if not isinstance(kind, str) or len(kind) > 80:
        raise serializers.ValidationError('Tipo de evento inválido.')
    if kind not in INVOICE_EVENTS | SUB_EVENTS:
        return 'ignored'
    if payload.get('version') != '2.0.0':
        raise serializers.ValidationError('Use a versão 2.0.0 da Hubla.')
    event = object_value(payload.get('event'))
    product = object_value(event.get('product'))
    product_id = required_id(product.get('id'))
    if product_id not in settings.HUBLA_PRODUCT_IDS:
        return 'unrelated_product'
    products = event.get('products', [])
    if not isinstance(products, list) or any(not isinstance(p, dict) or p.get('id') != product_id for p in products):
        raise serializers.ValidationError('Use envio por produto, não fatura agregada.')
    if kind in INVOICE_EVENTS:
        entity = object_value(event.get('invoice'))
        if entity.get('childInvoiceIds'):
            return 'aggregate_ignored'
        subscription_id = required_id(entity.get('subscriptionId'))
        subscriptions = event.get('subscriptions', [])
        if not isinstance(subscriptions, list) or len(subscriptions) != 1:
            raise serializers.ValidationError('Esperada exatamente uma assinatura mensal.')
        info = object_value(subscriptions[0])
        if info.get('id') != subscription_id:
            raise serializers.ValidationError('Assinatura divergente.')
    else:
        entity = object_value(event.get('subscription'))
        subscription_id = required_id(entity.get('id'))
        info = entity
    if info.get('type') != 'recurring' or info.get('billingCycleMonths') != 1 or info.get('quantity', 1) != 1:
        return 'not_monthly'
    buyer = object_value(event.get('user'))
    email_field = serializers.EmailField(max_length=254)
    email = email_field.run_validation(buyer.get('email')).lower()
    receipt, new = WebhookReceipt.objects.get_or_create(key=key, defaults={'kind': kind})
    if not new:
        return 'duplicate'

    user, created = get_or_create_student(email, str(buyer.get('firstName') or ''))
    sub, _ = Subscription.objects.select_for_update().get_or_create(
        external_id=subscription_id, defaults={'user': user, 'product_id': product_id, 'sandbox': settings.HUBLA_SANDBOX})
    if sub.sandbox != settings.HUBLA_SANDBOX or sub.user_id != user.pk or sub.product_id != product_id:
        raise serializers.ValidationError('Identidade de assinatura divergente; conferir na Hubla.')
    ver = version(entity.get('version'))
    if kind in INVOICE_EVENTS:
        invoice_id = required_id(entity.get('id'))
        current = Invoice.objects.select_for_update().filter(external_id=invoice_id).first()
        if current and current.subscription_id != sub.pk:
            raise serializers.ValidationError('Fatura vinculada a outra assinatura.')
        state = entity.get('status')
        if not isinstance(state, str) or len(state) > 24:
            raise serializers.ValidationError('Status Hubla inválido.')
        # The generic status event also reports partial refunds/payments: don't grant or
        # revoke for these; use the dedicated full payment/full refund events.
        if kind == 'invoice.status_updated' and state not in REVOKE_STATES:
            return 'no_entitlement_change'
        if kind == 'invoice.payment_succeeded' and state != 'paid':
            raise serializers.ValidationError('Pagamento não confirmado.')
        if kind == 'invoice.refunded' and state != 'refunded':
            raise serializers.ValidationError('Reembolso não confirmado.')
        if kind == 'invoice.created' and (current or state != 'unpaid'):
            return 'no_entitlement_change'
        if current and ver <= current.version:
            return 'stale'
        paid_at = current.paid_at if current else None
        paid_until = None
        amount = object_value(entity.get('amount') or {})
        cents = amount.get('totalCents', current.amount_cents if current else None)
        currency = entity.get('currency', current.currency if current else '')
        if cents is not None and (type(cents) is not int or not 0 <= cents < 2**63):
            raise serializers.ValidationError('Valor inválido.')
        if not isinstance(currency, str) or len(currency) > 3:
            raise serializers.ValidationError('Moeda inválida.')
        due = date(entity['dueDate']) if entity.get('dueDate') else (current.due_at if current else None)
        if kind == 'invoice.created':
            state = 'unpaid'
        elif kind == 'invoice.payment_succeeded':
            paid_at = date(entity.get('saleDate'))
            due = date(entity.get('dueDate'))
            # A late event must not extend access based on when we received it.
            paid_until = next_month(max(due, paid_at))
            state = 'paid'
        elif kind == 'invoice.refunded':
            state = 'refunded'
        elif kind == 'invoice.status_updated':
            pass
        else:
            # A failure/expiry of another renewal invoice must not revoke a paid period.
            state = 'failed' if kind == 'invoice.payment_failed' else 'expired'
        Invoice.objects.update_or_create(external_id=invoice_id, defaults={
            'subscription': sub, 'version': ver, 'status': state, 'due_at': due,
            'paid_at': paid_at, 'paid_until': paid_until, 'amount_cents': cents, 'currency': currency.upper(),
        })
        if state == 'paid' and paid_until > timezone.now() and (not sub.revoked_at or paid_at > sub.revoked_at):
            # Never unlock a program manually restricted by the trainer.
            for program in Program.objects.filter(pk__in=settings.HUBLA_PROGRAM_IDS, is_active=True):
                StudentAssignment.objects.get_or_create(user=user, program=program, defaults={'notes':'Hubla'})
            if created or user.must_set_password:
                transaction.on_commit(lambda: send_password_link(user))
        title = {'paid':'Pagamento confirmado', 'failed':'Falha de pagamento',
                 'expired':'Fatura vencida', 'refunded':'Pagamento reembolsado',
                 'chargeback':'Pagamento estornado', 'disputed':'Pagamento em disputa',
                 'canceled':'Fatura cancelada'}.get(state)
        if title and (not current or current.status != state):
            Notification.objects.create(user=user, title=title, message='Veja os detalhes em Minha assinatura.',
                                        reference_id=invoice_id[:100])
    else:
        if ver <= sub.version:
            return 'stale'
        sub.version = ver
        if kind in {'subscription.renewal_disabled', 'subscription.renewal_enabled'}:
            sub.auto_renew = kind == 'subscription.renewal_enabled'
        elif isinstance(entity.get('autoRenew'), bool):
            sub.auto_renew = entity['autoRenew']
        if kind in {'subscription.deactivated', 'subscription.expired', 'customer.member_removed'}:
            sub.auto_renew = False
            when = date(entity.get('modifiedAt'))
            sub.revoked_at = max(sub.revoked_at, when) if sub.revoked_at else when
        sub.save()
    return 'processed'


class HublaWebhook(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        if not settings.HUBLA_ENABLED or not settings.HUBLA_WEBHOOK_TOKEN or not settings.HUBLA_PRODUCT_IDS:
            return Response({'detail': 'Integração não configurada.'}, status=503)
        token = request.headers.get('x-hubla-token', '')
        if not secrets.compare_digest(token.encode(), settings.HUBLA_WEBHOOK_TOKEN.encode()):
            return Response({'detail': 'Token inválido.'}, status=status.HTTP_403_FORBIDDEN)
        sandbox = request.headers.get('x-hubla-sandbox', '').lower()
        if sandbox not in ('true', 'false'):
            return Response({'detail': 'Identifique o ambiente do webhook.'}, status=400)
        if (sandbox == 'true') != settings.HUBLA_SANDBOX:
            return Response({'detail': 'Ambiente não permitido.'}, status=403)
        key = required_id(request.headers.get('x-hubla-idempotency'))
        result = process(object_value(request.data), key)
        return Response({'result': result})
