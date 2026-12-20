from urllib.parse import parse_qsl, urlsplit
from django.core import mail
from django.core.management import call_command
from rest_framework.test import APITestCase
from apps.users.models import User
from apps.workouts.models import Workout
from apps.progress.models import WorkoutProgress
from apps.assignments.models import StudentAssignment
from apps.core.models import Invoice


class CoachingTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            "trainer@example.org", "strongPW123!"
        )
        self.user = User.objects.create_user(
            "member@example.org", "strongPW123!", status="active"
        )
        self.other = User.objects.create_user("other@example.org", status="active")
        self.path = f"/api/coaching/{self.user.pk}/"
        self.me = "/api/coaching/"
        self.workout = Workout.objects.create(
            title="Ficha", duration_minutes=10, created_by=self.admin
        )
        self.client.force_authenticate(self.user)

    def post(self, path, kind, **values):
        return self.client.post(path, dict(kind=kind, **values), format="json")

    def test_isolation(self):
        self.assertEqual(self.client.get(self.path).status_code, 403)
        self.assertEqual(self.client.get("/api/finance/").status_code, 403)
        self.assertEqual(self.post(self.me, "payment", invoice=1).status_code, 403)
        self.post(self.me, "message", text="olá")
        self.assertTrue(self.admin.notifications.exists())
        self.client.force_authenticate(self.other)
        self.assertFalse(self.client.get(self.me).data["messages"])
        self.client.force_authenticate(self.admin)
        self.assertEqual(
            self.client.get(self.path).data["messages"][0]["data"]["text"], "olá"
        )

    def test_finance(self):
        self.client.force_authenticate(self.admin)
        bill = dict(plan="Mensal", amount="109.90", due="2020-01-01")
        self.assertEqual(self.post(self.path, "invoice", **bill).status_code, 200)
        self.assertEqual(self.post(self.path, "invoice", **bill).status_code, 400)
        self.assertEqual(self.client.get("/api/finance/").data[0]["status"], "Vencido")
        pk = Invoice.objects.get().pk
        self.assertEqual(
            self.post(
                f"/api/coaching/{self.other.pk}/", "payment", invoice=pk
            ).status_code,
            404,
        )
        self.assertEqual(self.post(self.path, "payment", invoice=pk).status_code, 200)
        self.assertEqual(self.post(self.path, "payment", invoice=pk).status_code, 400)
        self.assertEqual(self.client.get("/api/finance/").data[0]["status"], "Pago")

    def test_plan(self):
        ex = dict(workout=str(self.workout.pk), sets=2, reps=10, kg="2.50")
        self.assertEqual(self.post(self.me, "session", **ex).status_code, 404)
        StudentAssignment.objects.create(user=self.user, workout=self.workout)
        self.assertEqual(self.post(self.me, "session", **ex).status_code, 200)
        self.client.force_authenticate(self.admin)
        self.post(self.path, "prescription", **ex)
        values = dict(
            track="Pós-parto",
            professional="Equipe",
            sequence=[ex["workout"]],
            guidance="Encontro individual",
        )
        for approved in (False, True):
            self.client.force_authenticate(self.admin)
            self.assertEqual(
                self.post(self.path, "track", **values, approved=approved).status_code,
                200,
            )
            self.client.force_authenticate(self.user)
            data = self.client.get(self.me).data
            self.assertEqual(bool(data["track"]), approved)
            self.assertIn(ex["workout"], data["prescriptions"])

    def test_goal(self):
        self.assertEqual(self.post(self.me, "goal", goal=8).status_code, 400)
        self.post(self.me, "goal", goal=1)
        for _ in range(2):
            WorkoutProgress.objects.create(
                user=self.user, workout=self.workout, duration_seconds=20
            )
        data = self.client.get(self.me).data
        self.assertEqual(data["days"], 1)
        self.assertIn("Desafio semanal concluído", data["medals"])

    def test_privacy(self):
        self.post(self.me, "privacy")
        self.assertTrue(self.admin.notifications.exists())
        export = self.post(self.me, "export")
        self.assertEqual(export.data["account"]["email"], self.user.email)
        self.assertNotIn("password", export.data["account"])

    def test_missing_origin(self):
        with self.settings(DEBUG=False, WEB_ORIGIN=""):
            self.assertEqual(
                self.client.post(
                    "/api/recovery/", {"email": self.user.email}
                ).status_code,
                503,
            )

    def test_recovery(self):
        self.client.force_authenticate(None)
        url = "/api/recovery/"
        for email in ("missing@example.org", self.user.email):
            self.assertEqual(self.client.post(url, {"email": email}).status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        values = dict(
            parse_qsl(urlsplit(mail.outbox[0].body.splitlines()[-1]).fragment)
        )
        values["password"] = "new-demoPW9923#"
        self.assertEqual(self.client.post(url, values).status_code, 200)
        self.assertEqual(self.client.post(url, values).status_code, 400)

    def test_demo(self):
        with self.settings(DEBUG=True):
            for _ in range(2):
                call_command("seed_demo")
        self.assertEqual(User.objects.filter(is_active=False).count(), 10)
        self.assertEqual(Workout.objects.filter(is_active=False).count(), 2)
