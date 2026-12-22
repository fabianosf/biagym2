from django.conf import settings
from django.db import models


class Subscription(models.Model):
    sandbox = models.BooleanField(default=True)
    external_id = models.CharField(max_length=128, unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='commercial_subscriptions')
    product_id = models.CharField(max_length=128)
    version = models.PositiveBigIntegerField(default=0)
    auto_renew = models.BooleanField(default=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class Invoice(models.Model):
    due_at = models.DateTimeField(null=True)
    reminded = models.BooleanField(default=False)
    amount_cents = models.PositiveBigIntegerField(null=True)
    currency = models.CharField(max_length=3, blank=True)

    external_id = models.CharField(max_length=128, unique=True)
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE, related_name='invoices')
    version = models.PositiveBigIntegerField()
    status = models.CharField(max_length=24)
    paid_at = models.DateTimeField(null=True, blank=True)
    paid_until = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class WebhookReceipt(models.Model):
    key = models.CharField(max_length=128, unique=True)
    kind = models.CharField(max_length=80)
    received_at = models.DateTimeField(auto_now_add=True)
