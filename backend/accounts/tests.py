from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import PasswordResetToken


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class PasswordResetTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='fonda',
            email='fonda@example.com',
            password='ClaveSegura123',
        )

    def test_request_sends_single_use_link_and_confirm_changes_password(self):
        Token.objects.create(user=self.user)
        response = self.client.post(
            '/api/accounts/password-reset/request/',
            {'email': 'FONDA@example.com'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        raw_token = mail.outbox[0].body.split('reset_token=')[1].split()[0]

        response = self.client.post(
            '/api/accounts/password-reset/confirm/',
            {'token': raw_token, 'new_password': 'NuevaClaveSegura456'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('NuevaClaveSegura456'))
        self.assertFalse(Token.objects.filter(user=self.user).exists())
        self.assertIsNotNone(PasswordResetToken.objects.get().used_at)

        response = self.client.post(
            '/api/accounts/password-reset/confirm/',
            {'token': raw_token, 'new_password': 'OtraClaveSegura789'},
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_unknown_email_gets_generic_response_without_email(self):
        response = self.client.post(
            '/api/accounts/password-reset/request/',
            {'email': 'nadie@example.com'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)
