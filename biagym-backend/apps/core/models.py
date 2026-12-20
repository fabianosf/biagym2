from django.db import models
from apps.users.models import User


class Coaching(models.Model):
    student = models.OneToOneField(User, on_delete=models.CASCADE)
    goal = models.PositiveSmallIntegerField(default=3)
    track = models.CharField(max_length=60, blank=True)
    sequence = models.JSONField(default=list)
    guidance = models.TextField(blank=True)
    professional = models.CharField(max_length=120, blank=True)
    approved = models.BooleanField(default=False)


class Entry(models.Model):
    """Validated activity history. Keep author separate from the account concerned."""

    student = models.ForeignKey(User, on_delete=models.CASCADE)
    actor = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    kind = models.CharField(max_length=32, db_index=True)
    data = models.JSONField(default=dict)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]
        indexes = [models.Index(fields=["student", "kind", "id"])]


class Invoice(models.Model):
    student = models.ForeignKey(User, on_delete=models.CASCADE)
    plan = models.CharField(max_length=80)
    due = models.DateField(db_index=True)
    amount = models.DecimalField(max_digits=9, decimal_places=2)
    paid = models.DateField(null=True)

    class Meta:
        ordering = ["-due"]
        constraints = [
            models.UniqueConstraint(fields=["student", "due"], name="student_cycle")
        ]
