from datetime import timedelta
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.test import override_settings
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APITestCase, APIClient
from apps.core.tests.factories import create_admin, create_student, create_program, create_workout
from apps.users.models import User
from .models import Content, Invoice, Subscription, Measurement, WebhookReceipt
from .access import has_access


@override_settings(COMMERCIAL_MODE=True, HUBLA_WEBHOOK_TOKEN='test-token',
                   HUBLA_PRODUCT_IDS={'mae-monthly'}, HUBLA_SANDBOX=True,
                   PUBLIC_APP_URL='https://mae.example', HUBLA_CHECKOUT_URL='https://pay.hubla.com.br/example')
class CommercialTests(APITestCase):
    def setUp(self):
        self.student = create_student(email='student@example.com')
        self.admin = create_admin()
        self.now = timezone.now()
        self.hook = '/api/commercial/hubla/webhook/'
        self.seq = 0

    def event(self, kind='invoice.payment_succeeded', *, invoice='invoice-1', subscription='sub-1',
              version=1, state='paid', purchaser='student@example.com', due=None, product='mae-monthly',
              sale=None, token='test-token', sandbox='true', key=None):
        self.seq += 1
        due = due or self.now
        sale = sale or due
        event = {'product': {'id': product}, 'products': [{'id': product}],
                 'user': {'email': purchaser, 'firstName': 'Maria'}}
        info = {'id': subscription, 'type': 'recurring', 'billingCycleMonths': 1, 'quantity': 1}
        if kind.startswith('invoice.'):
            event['subscriptions'] = [info]
            event['invoice'] = {'id': invoice, 'subscriptionId': subscription, 'version': version,
                                'status': state, 'dueDate': due.isoformat(), 'saleDate': sale.isoformat()}
        else:
            event['subscription'] = {**info, 'version': version, 'status': state,
                                     'autoRenew': kind != 'subscription.renewal_disabled', 'modifiedAt': due.isoformat()}
        return APIClient().post(self.hook, {'type': kind, 'version': '2.0.0', 'event': event},
                                format='json', HTTP_X_HUBLA_TOKEN=token,
                                HTTP_X_HUBLA_SANDBOX=sandbox, HTTP_X_HUBLA_IDEMPOTENCY=key or f'event-{self.seq}')

    def test_no_payment_no_access_but_membership_available(self):
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get('/api/workouts/library/').status_code,403)
        self.assertEqual(self.client.get('/api/programs/student_programs/').status_code,403)
        self.assertEqual(self.client.get('/api/users/dashboard/student/').status_code,403)
        self.assertFalse(self.client.get('/api/commercial/membership/').data['has_access'])
        self.assertEqual(self.client.get('/api/users/me/').status_code,200)

    def test_webhook_auth_environment_product_and_duplicates(self):
        self.assertEqual(self.event(token='wrong').status_code,403)
        self.assertEqual(self.event(sandbox='false').status_code,403)
        self.assertEqual(self.event(product='other').data['result'],'unrelated_product')
        self.assertEqual(Invoice.objects.count(),0)
        self.assertEqual(self.event(key='same').status_code,200)
        self.assertEqual(self.event(key='same').data['result'],'duplicate')
        self.assertEqual(Invoice.objects.count(),1)
        self.assertEqual(WebhookReceipt.objects.count(),1)

    def test_full_catalog_payment_refund_and_renewal(self):
        program = create_program(self.admin)
        workout = create_workout(self.admin, program=program)
        create_workout(self.admin,title='draft',is_active=False)
        self.assertEqual(self.event().status_code,200)
        self.client.force_authenticate(self.student)
        self.assertEqual(len(self.client.get('/api/workouts/library/').data['workouts']),1)
        self.assertEqual(len(self.client.get('/api/programs/student_programs/').data['programs']),1)
        self.assertEqual(self.client.post(f'/api/workouts/{workout.id}/complete/', {'duration_seconds':20},format='json').status_code,200)
        self.assertEqual(self.client.post(f'/api/workouts/{workout.id}/favorite/',{},format='json').status_code,200)
        self.event('invoice.payment_failed',invoice='failed',state='unpaid')
        self.assertTrue(has_access(self.student))
        self.event('subscription.renewal_disabled',version=2)
        self.assertTrue(has_access(self.student))
        self.assertFalse(self.client.get('/api/commercial/membership/').data['auto_renew'])
        self.event(invoice='invoice-2',due=self.now+timedelta(days=1))
        self.event('invoice.refunded',version=2,state='refunded')
        self.assertTrue(has_access(self.student))
        self.event('invoice.refunded',invoice='invoice-2',version=2,state='refunded')
        self.assertFalse(has_access(self.student))
        self.event(invoice='invoice-2',version=1)
        self.assertFalse(has_access(self.student))

    def test_expiration_and_delayed_payment(self):
        self.event(due=self.now-timedelta(days=60))
        self.assertFalse(has_access(self.student))
        self.event(invoice='next')
        self.assertTrue(has_access(self.student))
        Invoice.objects.filter(external_id='next').update(paid_until=self.now-timedelta(seconds=1))
        self.assertFalse(has_access(self.student))

    def test_deactivation_does_not_allow_old_payment_to_reopen(self):
        self.event('subscription.deactivated',version=3,state='inactive',due=self.now+timedelta(seconds=1))
        self.event()
        self.assertFalse(has_access(self.student))
        self.event('subscription.activated',version=2)
        self.assertFalse(has_access(self.student))
        self.event(invoice='new',due=self.now+timedelta(days=1))
        self.assertTrue(has_access(self.student))

    def test_status_partial_does_not_grant_or_revoke(self):
        self.event('invoice.status_updated',state='paid',version=3)
        self.assertFalse(has_access(self.student))
        self.event(version=3)
        self.assertTrue(has_access(self.student))
        self.event('invoice.status_updated',state='refunded',version=4)
        self.assertTrue(has_access(self.student))
        self.event('invoice.refunded',state='refunded',version=4)
        self.assertFalse(has_access(self.student))

    def test_new_buyer_needs_email_ownership_and_reset_link_single_use(self):
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.event(purchaser='new@example.com').status_code,200)
        user=User.objects.get(email='new@example.com')
        self.assertFalse(user.has_usable_password())
        self.assertFalse(has_access(user))
        self.assertEqual(len(mail.outbox),1)
        self.assertIn('https://mae.example/aluno/redefinir',mail.outbox[0].body)
        payload={'uid': urlsafe_base64_encode(force_bytes(user.pk)),
                 'token': default_token_generator.make_token(user), 'password':'StrongPassword123!'}
        self.assertEqual(self.client.post('/api/commercial/reset/',payload,format='json').status_code,200)
        user.refresh_from_db()
        self.assertTrue(has_access(user))
        self.assertEqual(self.client.post('/api/commercial/reset/',payload,format='json').status_code,400)

    def test_admin_email_cannot_be_claimed_by_webhook(self):
        self.assertEqual(self.event(purchaser=self.admin.email).status_code,400)
        self.assertFalse(Subscription.objects.exists())

    def test_admin_content_and_student_wellness_isolation(self):
        self.event()
        self.client.force_authenticate(self.admin)
        published = self.client.post('/api/commercial/content/',{'kind':'habit','title':'Hábito','published':True},format='json')
        self.assertEqual(published.status_code,201)
        Content.objects.create(kind='recipe',title='draft',published=False)
        self.client.force_authenticate(self.student)
        self.assertEqual(len(self.client.get('/api/commercial/content/').data),1)
        self.assertEqual(self.client.post('/api/commercial/content/',{'kind':'recipe','title':'no'},format='json').status_code,403)
        self.assertEqual(self.client.post('/api/commercial/wellness/',{'kind':'habit','habit':published.data['id'],'checked':True},format='json').status_code,200)
        self.assertEqual(self.client.post('/api/commercial/wellness/',{'kind':'measurement','waist_cm':90},format='json').status_code,200)
        other=create_student(email='other@example.com',access_code='OTHERCODE')
        own=Measurement.objects.create(user=other,day=timezone.localdate(),weight_kg=70)
        self.assertEqual(len(self.client.get('/api/commercial/wellness/').data['measurements']),1)
        self.client.delete('/api/commercial/wellness/?measurement='+str(own.pk))
        self.assertTrue(Measurement.objects.filter(pk=own.pk).exists())
        self.assertEqual(self.client.get('/api/commercial/subscribers/').status_code,403)

    def test_cookie_mutation_requires_csrf(self):
        client=APIClient(enforce_csrf_checks=True)
        logged=client.post('/api/users/login_with_password/',{'email':self.student.email,'password':'studentpass123'},format='json')
        self.assertEqual(logged.status_code,200)
        self.assertEqual(client.patch(f'/api/users/{self.student.pk}/',{'first_name':'Alterada'},format='json').status_code,403)
        client.get('/api/auth/csrf/')
        token=client.cookies['csrftoken'].value
        self.assertEqual(client.patch(f'/api/users/{self.student.pk}/',{'first_name':'Alterada'},format='json',HTTP_X_CSRFTOKEN=token).status_code,200)


    def test_resume_and_completion_idempotency(self):
        from uuid import uuid4
        from apps.progress.models import WorkoutProgress
        self.event()
        w = create_workout(self.admin)
        self.client.force_authenticate(self.student)
        url = f'/api/workouts/{w.id}/resume/'
        self.assertIsNone(self.client.get(url).data['resume'])
        session = str(uuid4())
        payload = {'session_id':session, 'elapsed_seconds':55,'position_seconds':60}
        self.assertEqual(self.client.put(url,payload,format='json').status_code,200)
        self.assertEqual(self.client.get(url).data['resume']['position_seconds'],60)
        self.assertEqual(self.client.put(url,{**payload,'elapsed_seconds':-1},format='json').status_code,400)
        other = create_student(email='isolation@example.com',access_code='ISOLATE1')
        self.event(purchaser=other.email, invoice='isolation-invoice', subscription='isolation-sub')
        self.client.force_authenticate(other)
        self.assertIsNone(self.client.get(url).data['resume'])
        self.client.force_authenticate(self.student)
        for _ in range(2):
            self.assertEqual(self.client.post(f'/api/workouts/{w.id}/complete/',{'session_id':session,'duration_seconds':55},format='json').status_code,200)
        self.assertEqual(WorkoutProgress.objects.filter(user=self.student).count(),1)
        self.assertIsNone(self.client.get(url).data['resume'])
        self.assertEqual(self.client.put(url,payload,format='json').status_code,409)

    def test_subscribers_pagination_filter_and_private_export(self):
        self.event()
        other = create_student(email='private@example.com',access_code='PRIVATE01')
        Measurement.objects.create(user=other, day=timezone.localdate(), weight_kg=80)
        self.client.force_authenticate(self.admin)
        response = self.client.get('/api/commercial/subscribers/?search=private&access=inactive')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.data['filtered'],1)
        self.assertEqual(response.data['active'],1)
        self.assertEqual(response.data['subscribers'][0]['email'],other.email)
        self.assertEqual(self.client.get('/api/commercial/subscribers/?page=abc').status_code,400)
        self.client.force_authenticate(self.student)
        export = self.client.get('/api/commercial/privacy/export/')
        self.assertEqual(export.status_code,200)
        self.assertEqual(export.data['measurements'],[])
        self.assertNotIn('password',export.data['profile'])
        self.assertIn('no-store',export['Cache-Control'])

    def test_malformed_webhook_rejected(self):
        self.assertEqual(self.event(kind='invoice.status_updated',state={}).status_code,400)
        self.assertEqual(Invoice.objects.count(),0)

    def test_content_audit(self):
        from .models import AdminAudit
        self.client.force_authenticate(self.admin)
        result = self.client.post('/api/commercial/content/',{'kind':'habit','title':'Audit','published':False},format='json')
        self.assertEqual(result.status_code,201)
        url = '/api/commercial/content/'+str(result.data['id'])+'/'
        self.assertEqual(self.client.patch(url,{'published':True},format='json').status_code,200)
        self.assertEqual(self.client.delete(url).status_code,204)
        self.assertEqual(set(AdminAudit.objects.values_list('action',flat=True)),{'content.create','content.update','content.delete'})

    def test_media_range_and_unpublished_visibility(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        self.event()
        with TemporaryDirectory() as root, override_settings(MEDIA_ROOT=Path(root)):
            (Path(root)/'video.mp4').write_bytes(b'1234567890')
            c = Content.objects.create(kind='education',title='Vídeo',video_url='https://mae.example/media/video.mp4')
            self.client.force_authenticate(self.student)
            self.assertEqual(self.client.get('/media/video.mp4').status_code,404)
            c.published=True
            c.save()
            ranged=self.client.get('/media/video.mp4',HTTP_RANGE='bytes=2-5')
            self.assertEqual(ranged.status_code,206)
            self.assertEqual(ranged['Content-Range'],'bytes 2-5/10')
            self.assertEqual(b''.join(ranged.streaming_content),b'3456')
            self.assertEqual(self.client.get('/media/video.mp4',HTTP_RANGE='bytes=99-100').status_code,416)
            self.assertEqual(self.client.head('/media/video.mp4')['Content-Length'],'10')

    def test_cookie_refresh_requires_csrf_and_does_not_expose_tokens(self):
        client=APIClient(enforce_csrf_checks=True)
        response=client.post('/api/users/login_with_password/',{'email':self.student.email,'password':'studentpass123'},format='json')
        self.assertEqual(response.status_code,200)
        self.assertEqual(client.post('/api/auth/token/refresh/',{},format='json').status_code,403)
        client.get('/api/auth/csrf/')
        response=client.post('/api/auth/token/refresh/',{},format='json',HTTP_X_CSRFTOKEN=client.cookies['csrftoken'].value)
        self.assertEqual(response.status_code,200)
        self.assertNotIn('access',response.data)
        self.assertNotIn('refresh',response.data)

    def test_guest_session_and_logout_after_expired_access(self):
        client = APIClient(enforce_csrf_checks=True)
        info = client.get('/api/auth/csrf/')
        self.assertIsNone(info.data['user'])
        self.assertFalse(info.data['can_refresh'])
        client.post('/api/users/login_with_password/', {
            'email': self.student.email, 'password': 'studentpass123'}, format='json')
        refresh = client.cookies['biagym-student-refresh'].value
        info = client.get('/api/auth/csrf/')
        self.assertEqual(info.data['user']['role'], 'student')
        self.assertTrue(info.data['can_refresh'])
        client.cookies['biagym-student-access'] = 'expired'
        self.assertEqual(client.post('/api/auth/logout/', {}, format='json').status_code, 403)
        result = client.post('/api/auth/logout/', {}, format='json', HTTP_X_CSRFTOKEN=info.data['csrf'])
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.cookies['biagym-student-refresh'].value, '')
        self.assertEqual(client.post('/api/auth/token/refresh/', {'refresh': refresh}, format='json').status_code, 401)
