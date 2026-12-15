from django.db import models
from django.db.models import Q, CheckConstraint, UniqueConstraint
import uuid
from apps.users.models import User
from apps.programs.models import Program
from apps.workouts.models import Workout


class StudentAssignment(models.Model):
    class Status(models.TextChoices):
        ACTIVE = 'active', 'Ativo'
        COMPLETED = 'completed', 'Concluído'
        LOCKED = 'locked', 'Bloqueado'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='assignments',
        db_index=True,
    )

    program = models.ForeignKey(
        Program,
        on_delete=models.CASCADE,
        related_name='assignments',
        null=True,
        blank=True,
        db_index=True,
    )

    workout = models.ForeignKey(
        Workout,
        on_delete=models.CASCADE,
        related_name='assignments',
        null=True,
        blank=True,
        db_index=True,
    )

    assigned_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='assigned_content',
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
        db_index=True,
    )

    notes = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Atribuições de Aluno'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status'], name='assign_user_status_idx'),
            models.Index(fields=['user', '-created_at'], name='assign_user_created_idx'),
            models.Index(fields=['status', '-created_at'], name='assign_status_created_idx'),
        ]
        constraints = [
            UniqueConstraint(
                fields=['user', 'workout'],
                name='assign_unique_user_workout',
                condition=Q(workout__isnull=False),
            ),
            UniqueConstraint(
                fields=['user', 'program'],
                name='assign_unique_user_program',
                condition=Q(program__isnull=False),
            ),
            CheckConstraint(
                condition=Q(program__isnull=False) | Q(workout__isnull=False),
                name='assign_program_or_workout',
            ),
        ]

    def __str__(self):
        if self.workout:
            return f"{self.user.email} - {self.workout.title}"
        return f"{self.user.email} - {self.program.title}"

    def clean(self):
        from django.core.exceptions import ValidationError
        if not self.program and not self.workout:
            raise ValidationError('Deve atribuir pelo menos um programa ou treino.')
