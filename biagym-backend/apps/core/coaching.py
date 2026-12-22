from datetime import timedelta
from decimal import Decimal
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers as s
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.users.models import User
from apps.users.permissions import IsAdminUser
from apps.notifications.models import Notification
from apps.progress.models import WorkoutProgress
from apps.workouts.models import Workout
from .models import Coaching, Entry, Invoice


class Message(s.Serializer):
    text = s.CharField(max_length=1500)


class Goal(s.Serializer):
    goal = s.IntegerField(min_value=1, max_value=7)


class Track(s.Serializer):
    sequence = s.ListField(child=s.UUIDField(), max_length=30, allow_empty=False)
    track = s.ChoiceField(
        choices=["Retorno à atividade", "Fortalecimento", "Pós-parto"]
    )
    guidance = s.CharField(max_length=1500)
    professional = s.CharField(max_length=120)
    approved = s.BooleanField()


class Exercise(s.Serializer):
    workout = s.UUIDField()
    sets = s.IntegerField(min_value=1, max_value=50)
    reps = s.IntegerField(min_value=1, max_value=500)
    kg = s.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0"))


class Assessment(s.Serializer):
    weight = s.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("1"))
    waist = s.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("1"))
    hip = s.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("1"))
    objective = s.CharField(max_length=200)


class Bill(s.Serializer):
    plan = s.CharField(max_length=80)
    due = s.DateField()
    amount = s.DecimalField(max_digits=9, decimal_places=2, min_value=Decimal("0.01"))


class Payment(s.Serializer):
    invoice = s.IntegerField(min_value=1)


def available(student):
    active = student.assignments.filter(status="active")
    return Workout.objects.filter(
        Q(pk__in=active.values("workout_id"))
        | Q(program_id__in=active.values("program_id")),
        is_active=True,
    )


def invoices(qs):
    today = timezone.localdate()
    for bill in qs.select_related("student"):
        yield dict(
            id=bill.pk,
            student=bill.student_id,
            name=bill.student.name,
            plan=bill.plan,
            due=bill.due,
            amount=str(bill.amount),
            paid=bill.paid,
            status=(
                "Pago" if bill.paid else "Vencido" if bill.due < today else "Em aberto"
            ),
        )


class Report(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response(list(invoices(Invoice.objects.all())))


class CoachingView(APIView):
    permission_classes = [IsAuthenticated]

    def subject(self, request, pk):
        if pk:
            if request.user.role != "admin":
                raise PermissionDenied()
            return get_object_or_404(User, pk=pk, role="student")
        if request.user.role != "student" or request.user.status != "active":
            raise PermissionDenied()
        return request.user

    def get(self, request, pk=None):
        user = self.subject(request, pk)
        from apps.billing.access import require_subscription
        require_subscription(request.user)
        profile = Coaching.objects.filter(student=user).first() or Coaching(
            student=user
        )
        today = timezone.localdate()
        start = today - timedelta(days=today.weekday())
        progress = WorkoutProgress.objects.filter(
            user=user, completed_at__lte=timezone.now()
        )
        days = (
            progress.filter(completed_at__date__gte=start)
            .dates("completed_at", "day")
            .count()
        )
        total = progress.count()
        medals = [
            name
            for minimum, name in [
                (1, "Primeiro treino"),
                (10, "10 treinos"),
                (50, "50 treinos"),
            ]
            if total >= minimum
        ]
        if days >= profile.goal:
            medals.append("Desafio semanal concluído")
        history = Entry.objects.filter(student=user)

        def records(kind):
            return list(
                history.filter(kind=kind).values("id", "created", "actor_id", "data")[
                    :100
                ]
            )

        track = (
            Track(profile).data if profile.track and (pk or profile.approved) else None
        )
        workouts = list(available(user).values("id", "title"))
        allowed = {str(w["id"]) for w in workouts}
        prescriptions = {}
        for item in history.filter(kind="prescription").values_list("data", flat=True):
            if item["workout"] in allowed:
                prescriptions.setdefault(item["workout"], item)
        return Response(
            dict(
                goal=profile.goal,
                days=days,
                medals=medals,
                track=track,
                messages=records("message"),
                sessions=records("session"),
                measurements=records("assessment"),
                prescriptions=prescriptions,
                workouts=workouts,
                bills=list(invoices(Invoice.objects.filter(student=user))),
                audit=(
                    list(history.values("kind", "created", "actor__email")[:40])
                    if pk
                    else []
                ),
            )
        )

    @transaction.atomic
    def post(self, request, pk=None):
        if request.COOKIES and not request.headers.get("Authorization"):
            SessionAuthentication().enforce_csrf(request)
        student = self.subject(request, pk)
        actions = {"message": Message, "goal": Goal}
        if pk:
            actions.update(
                track=Track,
                assessment=Assessment,
                prescription=Exercise,
                invoice=Bill,
                payment=Payment,
            )
        else:
            actions.update(session=Exercise, privacy=s.Serializer, export=s.Serializer)
        kind = request.data.get("kind")
        if kind not in ("privacy", "export"):
            from apps.billing.access import require_subscription
            require_subscription(request.user)
        if not isinstance(kind, str) or kind not in actions:
            raise PermissionDenied()
        form = actions[kind](data=request.data)
        form.is_valid(raise_exception=True)
        values = form.validated_data
        data = dict(form.data)
        if kind in ("goal", "track"):
            if kind == "track":
                if set(values["sequence"]) - set(
                    available(student).values_list("id", flat=True)
                ):
                    raise ValidationError("Escolha apenas treinos ativos atribuídos.")
                values["sequence"] = data["sequence"]
            Coaching.objects.update_or_create(student=student, defaults=values)
        elif kind in ("session", "prescription"):
            workout = get_object_or_404(available(student), pk=values["workout"])
            data["title"] = workout.title
        elif kind == "invoice":
            bill, new = Invoice.objects.get_or_create(
                student=student,
                due=values["due"],
                defaults={"plan": values["plan"], "amount": values["amount"]},
            )
            if not new:
                raise ValidationError("Já existe uma cobrança nesse vencimento.")
            data["invoice"] = bill.pk
        elif kind == "payment":
            bill = get_object_or_404(
                Invoice.objects.select_for_update(),
                student=student,
                pk=values["invoice"],
            )
            if bill.paid:
                raise ValidationError("Pagamento já registrado.")
            bill.paid = timezone.localdate()
            bill.save(update_fields=["paid"])
        if kind == "message":
            data["trainer"] = bool(pk)
        Entry.objects.create(student=student, actor=request.user, kind=kind, data=data)
        if kind == "export":
            return Response(
                dict(
                    account=User.objects.filter(pk=student.pk)
                    .values(
                        "email",
                        "phone",
                        "first_name",
                        "last_name",
                        "birth_date",
                        "weight",
                        "height",
                        "fitness_goal",
                        "avatar_url",
                    )
                    .get(),
                    progress=list(student.workout_progress.values()),
                    assignments=list(student.assignments.values()),
                    history=list(
                        Entry.objects.filter(student=student).values(
                            "created", "data", "kind"
                        )
                    ),
                    bills=list(invoices(Invoice.objects.filter(student=student))),
                )
            )
        if pk or kind in ("message", "privacy"):
            recipients = (
                [student] if pk else User.objects.filter(role="admin", is_active=True)
            )
            title = {
                "message": "Nova mensagem",
                "privacy": "Pedido de exclusão de dados",
                "invoice": "Nova cobrança",
                "payment": "Pagamento registrado",
            }.get(kind, "Plano atualizado")
            Notification.objects.bulk_create(
                [
                    Notification(
                        user=u,
                        title=title,
                        reference_id=str(student.pk),
                        message=(
                            "Confira seu perfil."
                            if pk
                            else f"Confira a ficha de {student.name}."
                        ),
                    )
                    for u in recipients
                ]
            )
        return Response({"ok": True})
