from django.db import models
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
        related_name='notifications'
    )
    
    title = models.CharField(max_length=200)
    message = models.TextField()
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.SYSTEM)
    
    reference_id = models.CharField(max_length=100, blank=True, null=True)
    
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name_plural = 'Notificações'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.email} - {self.title}"