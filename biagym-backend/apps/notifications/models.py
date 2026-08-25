from django.db import models
from django.db.models import Q
import uuid
from apps.users.models import User


class Notification(models.Model):
    class Type(models.TextChoices):
        WORKOUT = 'treino', 'Treino'
        PROGRAM = 'programa', 'Programa'
        STREAK = 'streak', 'Sequência'
        SYSTEM = 'sistema', 'Sistema'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications',
        db_index=True,
    )

    title = models.CharField(max_length=200)
    message = models.TextField()
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.SYSTEM, db_index=True)

    reference_id = models.CharField(max_length=100, blank=True, null=True, db_index=True)

    is_read = models.BooleanField(default=False, db_index=True)
    read_at = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        verbose_name_plural = 'Notificações'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read', '-created_at'], name='notif_user_read_idx'),
            models.Index(
                fields=['user', '-created_at'],
                name='notif_unread_idx',
                condition=Q(is_read=False),
            ),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.title}"
