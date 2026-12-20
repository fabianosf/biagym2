from django.conf import settings
from django.db.models import Q, F
from django.utils import timezone
from rest_framework.permissions import BasePermission

from .models import Invoice


def commercial_mode():
    return settings.COMMERCIAL_MODE


def eligible_invoices():
    return Invoice.objects.filter(
        status='paid', paid_until__gt=timezone.now(),
        subscription__user__is_active=True,
        subscription__user__role='student',
    ).filter(Q(subscription__revoked_at__isnull=True) | Q(paid_at__gt=F('subscription__revoked_at')))


def access_invoice(user):
    if not user.is_authenticated or user.role != 'student':
        return None
    return eligible_invoices().filter(subscription__user=user).order_by('-paid_until').first()


def has_access(user):
    return bool(user.is_authenticated and user.is_active and (
        user.role == 'admin' or (user.role == 'student' and user.status == 'active'
        and (not commercial_mode() or access_invoice(user) is not None))
    ))


class HasCommercialAccess(BasePermission):
    message = 'Sua assinatura precisa estar ativa para acessar este conteúdo.'

    def has_permission(self, request, view):
        return has_access(request.user)


def student_workouts(user):
    from apps.workouts.models import Workout
    if commercial_mode():
        return Workout.objects.filter(is_active=True).filter(Q(program__isnull=True) | Q(program__is_active=True))
    from apps.assignments.models import StudentAssignment
    assigned = StudentAssignment.objects.filter(user=user, status='active')
    return Workout.objects.filter(is_active=True).filter(
        Q(id__in=assigned.filter(workout__isnull=False).values('workout_id')) |
        Q(program_id__in=assigned.filter(program__isnull=False).values('program_id'))
    )


def student_programs(user):
    from apps.programs.models import Program
    if commercial_mode():
        return Program.objects.filter(is_active=True)
    from apps.assignments.models import StudentAssignment
    return Program.objects.filter(is_active=True, id__in=StudentAssignment.objects.filter(
        user=user, status='active', program__isnull=False).values('program_id'))
