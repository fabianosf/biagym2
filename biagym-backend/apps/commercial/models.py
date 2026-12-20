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


class Content(models.Model):
    class Kind(models.TextChoices):
        BANNER = 'banner', 'Banner'
        EXERCISE = 'exercise', 'Exercício'
        RECIPE = 'recipe', 'Receita'
        NUTRITION = 'nutrition', 'Nutrição'
        EDUCATION = 'education', 'Conteúdo educativo'
        CHALLENGE = 'challenge', 'Desafio'
        HABIT = 'habit', 'Hábito'

    image = models.URLField(max_length=500, blank=True)
    category = models.CharField(max_length=70, blank=True)
    ingredients = models.TextField(blank=True)
    steps = models.TextField(blank=True)
    minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    servings = models.PositiveSmallIntegerField(null=True, blank=True)
    target = models.PositiveSmallIntegerField(default=1, validators=[MinValueValidator(1)])
    publish_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    sets = models.PositiveSmallIntegerField(default=3)
    reps = models.CharField(max_length=40, blank=True)
    rest = models.PositiveSmallIntegerField(default=60)
    workout = models.ForeignKey('workouts.Workout', null=True, blank=True, on_delete=models.SET_NULL)

    @classmethod
    def visible(cls):
        from django.utils import timezone
        now = timezone.now()
        return cls.objects.filter(published=True).filter(
            models.Q(publish_at=None) | models.Q(publish_at__lte=now)
        ).filter(models.Q(expires_at=None) | models.Q(expires_at__gt=now))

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


class Entry(models.Model):
    """Personal journal. One mutable record per logical key and owner."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    kind = models.CharField(max_length=20)
    key = models.CharField(max_length=160)
    day = models.DateField()
    label = models.CharField(max_length=200)
    value = models.CharField(max_length=200, blank=True)
    content = models.ForeignKey(Content, null=True, on_delete=models.CASCADE)

    class Meta:
        ordering = ['-day', '-pk']
        constraints = [models.UniqueConstraint(fields=['user','kind','key'], name='journal_owner_key')]


class Ticket(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    question = models.CharField(max_length=1500)
    answer = models.CharField(max_length=1500, blank=True)
    created = models.DateTimeField(auto_now_add=True)


class Photo(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created = models.DateTimeField(auto_now_add=True)
    data = models.BinaryField()


class PushDevice(models.Model):
    pending_since = models.DateTimeField(null=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    endpoint = models.CharField(max_length=2048, unique=True)
    keys = models.JSONField()


class OtpUse(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    step = models.BigIntegerField(default=0)


class Incident(models.Model):
    area = models.CharField(max_length=40)
    code = models.PositiveSmallIntegerField()
    created = models.DateTimeField(auto_now_add=True, db_index=True)
