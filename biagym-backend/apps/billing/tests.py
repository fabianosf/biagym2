from datetime import timedelta
from django.core import mail
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase, APIClient
from apps.core.tests.factories import create_admin, create_student, create_program, create_workout
from apps.users.models import User
from apps.notifications.models import Notification
from .models import Invoice, WebhookReceipt
from .access import valid_invoices


def has_access(user):
    return valid_invoices().filter(subscription__user=user).exists()


@override_settings(HUBLA_ENABLED=True, HUBLA_WEBHOOK_TOKEN='test-token',
                   HUBLA_PRODUCT_IDS={'mae-monthly'}, HUBLA_SANDBOX=True,
                   HUBLA_CHECKOUT_URL='https://pay.hubla.com.br/example')
class BillingTests(APITestCase):
    def setUp(self):
        self.student = create_student(email='student@example.com')
        self.admin = create_admin()
        self.now = timezone.now()
        self.hook = '/api/billing/hubla/webhook/'
        self.seq = 0

    def event(self, kind='invoice.payment_succeeded', *, invoice='invoice-1', subscription='sub-1',
              version=1, state='paid', purchaser='student@example.com', due=None, product='mae-monthly',
              sale=None, token='test-token', sandbox='true', key=None):
        self.seq += 1
        due = due or self.now
        sale = sale or due
        event = {'product': {'id': product}, 'products': [{'id': product}],
                 'user': {'email': purchaser, 'firstName': 'Maria', 'phone': '5511999999999'}}
        info = {'id': subscription, 'type': 'recurring', 'billingCycleMonths': 1, 'quantity': 1}
        if kind.startswith('invoice.'):
            event['subscriptions'] = [info]
            event['invoice'] = {'id': invoice, 'subscriptionId': subscription, 'version': version,
                                'currency':'BRL', 'amount':{'totalCents':12345},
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
        self.assertFalse(self.client.get('/api/billing/membership/').data['active'])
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
        self.enterContext(self.settings(HUBLA_PROGRAM_IDS=[program.pk]))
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
        self.assertFalse(self.client.get('/api/billing/membership/').data['auto_renew'])
        self.event(invoice='invoice-2',due=self.now+timedelta(days=1),sale=self.now)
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
        self.event('subscription.deactivated',version=3,state='inactive',due=self.now-timedelta(seconds=1))
        self.event(due=self.now-timedelta(days=1))
        self.assertFalse(has_access(self.student))
        self.event('subscription.activated',version=2)
        self.assertFalse(has_access(self.student))
        self.event(invoice='new',due=self.now+timedelta(days=1),sale=self.now)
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

    def test_first_access(self):
        with self.captureOnCommitCallbacks(execute=True):
            self.event(purchaser='new@example.com')
        call_command("send_welcomes")
        user = User.objects.get(email='new@example.com')
        self.assertFalse(user.has_usable_password())
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('/aluno/recuperar#uid=', mail.outbox[0].body)
        self.client.post('/api/recovery/', {'email':user.email})
        self.assertEqual(len(mail.outbox), 2)
        token = mail.outbox[1].body.split('&token=')[1].strip()
        response = self.client.post('/api/recovery/', {'uid':str(user.pk),'token':token,'password':'FreshTest!25129'})
        self.assertEqual(response.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password('FreshTest!25129'))
        self.assertFalse(user.must_set_password)

    def test_reporting_and_isolation(self):
        self.event()
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get('/api/billing/report/').status_code,403)
        self.assertEqual(len(self.client.get('/api/billing/membership/').data['invoices']),1)
        self.client.force_authenticate(create_student(email='other@example.com', access_code='OTHER'))
        self.assertEqual(self.client.get('/api/billing/membership/').data['invoices'],[])
        self.client.force_authenticate(self.admin)
        result = self.client.get('/api/billing/report/').data
        self.assertEqual(result['monthly'][0]['total'], 12345)
        self.assertEqual(result['active'],1)
        self.assertEqual(self.event(purchaser=self.admin.email).status_code,400)

    def test_reminder_and_access_after_expiration(self):
        self.event()
        self.client.force_authenticate(self.student)
        Invoice.objects.update(paid_until=self.now+timedelta(days=1))
        for _ in range(2):
            call_command('remind_subscriptions')
        self.assertEqual(Notification.objects.filter(title__contains='terminando').count(),1)
        Invoice.objects.update(paid_until=self.now-timedelta(seconds=1))
        for url in ['/api/workouts/', '/api/programs/', '/api/coaching/', '/api/users/dashboard/student/']:
            self.assertEqual(self.client.get(url).status_code,403,url)

    def test_payment_mode_switch(self):
        self.event()
        with self.settings(HUBLA_SANDBOX=False):
            self.assertFalse(has_access(self.student))
        with self.settings(HUBLA_ENABLED=False):
            self.assertEqual(self.event().status_code,503)
            self.assertFalse(self.client.get('/api/billing/checkout/').data['checkout'])

    def test_protected_media_and_blocked_user(self):
        from apps.core.views import serve_protected_media
        from rest_framework.test import APIRequestFactory, force_authenticate
        request = APIRequestFactory().get('/media/video.mp4')
        force_authenticate(request, user=self.student)
        self.assertEqual(serve_protected_media(request, path='video.mp4').status_code,403)
        self.student.status = 'blocked'
        self.student.save()
        self.event()
        self.assertFalse(has_access(self.student))

    def test_chargeback_and_pending_invoice(self):
        self.event('invoice.created', state='unpaid')
        self.assertFalse(has_access(self.student))
        self.event(version=2)
        self.assertTrue(has_access(self.student))
        self.event('invoice.status_updated', state='chargeback', version=3)
        self.assertFalse(has_access(self.student))
        self.assertEqual(self.event(version=2).data['result'], 'stale')

    def test_locked_program_and_month_boundary(self):
        from apps.assignments.models import StudentAssignment
        from .webhook import next_month
        program = create_program(self.admin)
        item = StudentAssignment.objects.create(user=self.student,program=program,status='locked')
        with self.settings(HUBLA_PROGRAM_IDS=[program.pk]):
            self.event()
        item.refresh_from_db()
        self.assertEqual(item.status, 'locked')
        self.assertEqual(next_month(self.now.replace(year=2028,month=1,day=31)).day,29)

    def test_invitation_and_revoke(self):
        url = f'/api/billing/invitations/{self.student.pk}/'
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.post(url, {'action':'grant','days':7}).status_code,403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post(url, {'action':'grant','days':0}).status_code,400)
        self.assertEqual(self.client.post(url, {'action':'grant','days':7}).status_code,200)
        self.assertEqual(self.client.post(url, {'action':'grant','days':7}).status_code,400)
        call_command('send_welcomes')
        self.assertIn('cortesia',mail.outbox[0].body)
        self.assertFalse(Invoice.objects.exists())
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get('/api/workouts/').status_code,200)
        self.assertTrue(self.client.get('/api/billing/membership/').data['courtesy_until'])
        self.client.force_authenticate(self.admin)
        self.client.post(url, {'action':'revoke'})
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get('/api/workouts/').status_code,403)

    def test_pending_gets_link_and_renewal_does_not_repeat(self):
        self.student.status = 'pending'
        self.student.must_set_password = True
        self.student.save()
        self.event()
        self.event(invoice='another')
        call_command('send_welcomes')
        call_command('send_welcomes')
        self.student.refresh_from_db()
        self.assertEqual(self.student.status,'active')
        self.assertEqual(len(mail.outbox),1)
        self.assertIn('/instalar', mail.outbox[0].body)
        self.assertIn('#uid=', mail.outbox[0].body)

    def test_failed_email_retried_and_refunded_welcome_skipped(self):
        from unittest.mock import patch
        from .models import Welcome
        self.event()
        with patch('apps.billing.welcome.send_mail', side_effect=OSError):
            call_command('send_welcomes')
        self.assertEqual(Welcome.objects.get().attempts,1)
        Welcome.objects.update(next_try=self.now)
        call_command('send_welcomes')
        self.assertEqual(len(mail.outbox),1)
        self.event(invoice='other', subscription='other', purchaser='another@example.org')
        self.event('invoice.refunded', invoice='other', subscription='other', purchaser='another@example.org',
                   state='refunded',version=2)
        call_command('send_welcomes')
        self.assertEqual(len(mail.outbox),1)

    @override_settings(WHATSAPP_ENABLED=True,HUBLA_SANDBOX=False,WHATSAPP_PHONE_ID='123',
                       WHATSAPP_TEMPLATE='boas_vindas',WHATSAPP_TOKEN='test-only',WHATSAPP_GRAPH_VERSION='v1.0')
    def test_whatsapp_requires_matching_permission(self):
        from unittest.mock import patch
        from .models import Welcome
        url = '/api/billing/whatsapp/'
        data = {'email':self.student.email,'phone':'(11) 99999-9999','accepted':False}
        self.assertEqual(self.client.post(url,data,format='json').status_code,400)
        data['accepted'] = True
        self.assertEqual(self.client.post(url,data,format='json').status_code,204)
        self.event(purchaser='different@example.org', subscription='other', invoice='other',sandbox='false')
        self.event(sandbox='false')
        self.event(sandbox='false',invoice='renewal')
        with patch('apps.billing.welcome.requests.post') as send:
            send.return_value.status_code=200
            send.return_value.json.return_value={'messages':[{'id':'test'}]}
            call_command('send_welcomes')
            call_command('send_welcomes')
            send.assert_called_once()
            payload=send.call_args.kwargs['json']
            self.assertEqual(payload['to'],'5511999999999')
            self.assertNotIn('token',str(payload))
        self.assertEqual(Welcome.objects.get(channel='whatsapp').phone,'')
