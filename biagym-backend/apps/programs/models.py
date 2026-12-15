from django.db import models
from django.db.models import Q, CheckConstraint
import uuid
from apps.users.models import User


class Program(models.Model):
    class Level(models.TextChoices):
        BEGINNER = 'iniciante', 'Iniciante'
        INTERMEDIATE = 'intermediario', 'Intermediário'
        ADVANCED = 'avancado', 'Avançado'
        ALL = 'todos', 'Todos os Níveis'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200, db_index=True)
    description = models.TextField()
    cover_image = models.URLField(blank=True, null=True, max_length=500)

    duration_weeks = models.PositiveIntegerField()
    level = models.CharField(max_length=20, choices=Level.choices, default=Level.ALL, db_index=True)

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_programs',
    )

    is_active = models.BooleanField(default=True, db_index=True)
    order = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']
        verbose_name_plural = 'Programas'
        indexes = [
            models.Index(fields=['is_active', 'order'], name='programs_active_order_idx'),
            models.Index(fields=['created_by', '-created_at'], name='programs_creator_idx'),
        ]
        constraints = [
            CheckConstraint(
                condition=Q(duration_weeks__gte=1),
                name='programs_duration_positive',
            ),
        ]

    def __str__(self):
        return self.title

    @property
    def total_workouts(self):
        return self.workouts.count()

    @property
    def assigned_students_count(self) -> int:
        from apps.assignments.models import StudentAssignment
        return StudentAssignment.objects.filter(program=self).count()
