from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class Subscription(models.Model):
    external_id = models.CharField(max_length=128, unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='commercial_subscriptions')
    product_id = models.CharField(max_length=128)
    version = models.PositiveBigIntegerField(default=0)
    auto_renew = models.BooleanField(default=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class Invoice(models.Model):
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


class Content(models.Model):
    class Kind(models.TextChoices):
        EXERCISE = 'exercise', 'Exercício'
        RECIPE = 'recipe', 'Receita'
        NUTRITION = 'nutrition', 'Nutrição'
        EDUCATION = 'education', 'Conteúdo educativo'
        CHALLENGE = 'challenge', 'Desafio'
        HABIT = 'habit', 'Hábito'

    kind = models.CharField(max_length=20, choices=Kind.choices, db_index=True)
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    video_url = models.URLField(max_length=500, blank=True)
    published = models.BooleanField(default=False, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']


class HabitCheck(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    habit = models.ForeignKey(Content, on_delete=models.CASCADE)
    day = models.DateField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'habit', 'day'], name='unique_daily_habit')]


class Measurement(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    day = models.DateField()
    weight_kg = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(500)])
    waist_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(500)])
    hip_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(500)])

    class Meta:
        ordering = ['-day']
        constraints = [models.UniqueConstraint(fields=['user', 'day'], name='unique_daily_measurement')]


class WeeklyGoal(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    sessions = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(21)])


class WorkoutResume(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    workout = models.ForeignKey('workouts.Workout', on_delete=models.CASCADE)
    session_id = models.UUIDField()
    elapsed_seconds = models.PositiveIntegerField(default=0)
    position_seconds = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'workout'], name='unique_workout_resume')]


class AdminAudit(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=50, db_index=True)
    target = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at', '-id']
