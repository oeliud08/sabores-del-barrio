# Registration and login views for restaurant owners.
# Both return a token; the frontend stores it and sends it as
# "Authorization: Token <token>" on private requests.
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from .emails import send_password_reset_email, send_verification_email
import hashlib
from .serializers import RegisterSerializer
from django.utils import timezone
from .emails import send_verification_email
from .models import EmailVerificationToken, PasswordResetToken
from rest_framework.throttling import AnonRateThrottle
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

class LoginThrottle(AnonRateThrottle):
    scope = 'auth_login'


class RegisterThrottle(AnonRateThrottle):
    scope = 'auth_register'


class ResendThrottle(AnonRateThrottle):
    scope = 'auth_resend'


class VerifyThrottle(AnonRateThrottle):
    scope = 'auth_verify'


class PasswordResetRequestThrottle(AnonRateThrottle):
    scope = 'auth_password_reset_request'


class PasswordResetConfirmThrottle(AnonRateThrottle):
    scope = 'auth_password_reset_confirm'
    
class RegisterView(APIView):
    throttle_classes = [RegisterThrottle]
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        user = serializer.save()
        try:
            send_verification_email(user)
        except:
        # The account exists but stays inactive. The owner can
        # ask for a new confirmation email from the login.
            pass
        return Response(
            {
                'message': 'Cuenta creada. Revisa tu correo para confirmar tu registro.',
                'email': user.email,
            },
            status=status.HTTP_201_CREATED,
        )



class LoginView(APIView):
    throttle_classes = [LoginThrottle]

    def post(self, request):
        # Login by email, as shown in the reference design.
        email = (request.data.get('email') or '').strip().lower()
        password = request.data.get('password') or ''
        user = User.objects.filter(email__iexact=email).first()
        if user is None or not user.check_password(password):
            # Same answer for unknown email and wrong password,
            # so nobody can discover which emails are registered.
            return Response(
                {'error': 'Correo o contraseña incorrectos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not user.is_active:
            # Only revealed after the correct password: the account
            # exists, but the email has not been confirmed yet.
            return Response(
                {
                    'error': (
                        'Tu correo aún no está confirmado. '
                        'Revisa tu bandeja de entrada o pide un nuevo enlace.'
                    ),
                    'code': 'email_not_verified',
                    'email': user.email,
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'username': user.username, 'token': token.key})
    

class VerifyEmailView(APIView):
    throttle_classes = [VerifyThrottle]
    def post(self, request):
        raw_token = request.data.get('token', '')
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        try:
            verification = EmailVerificationToken.objects.select_related(
                'user'
            ).get(token_hash=token_hash)
        except EmailVerificationToken.DoesNotExist:
            return Response(
                {'error': 'El enlace no es válido o ya venció. Pide uno nuevo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not verification.is_valid():
            return Response(
                {'error': 'El enlace no es válido o ya venció. Pide uno nuevo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = verification.user
        user.is_active = True
        user.save(update_fields=['is_active'])
        verification.used_at = timezone.now()
        verification.save(update_fields=['used_at'])
        return Response(
            {'message': 'Correo confirmado. Ya puedes iniciar sesión.'}
        )



class ResendVerificationView(APIView):
    throttle_classes = [ResendThrottle]
    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        if user is not None and not user.is_active:
            try:
                send_verification_email(user)
            except Exception:
                pass
        # Same answer whether the email exists or not, so nobody
        # can use this endpoint to discover registered emails.
        return Response(
            {
                'message': (
                    'Si el correo está registrado y pendiente de '
                    'confirmar, te enviamos un nuevo enlace.'
                )
            }
        )
        


class PasswordResetRequestView(APIView):
    throttle_classes = [PasswordResetRequestThrottle]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user is not None:
            try:
                send_password_reset_email(user)
            except Exception:
                pass
        # Generic response: do not reveal whether the email is registered.
        return Response(
            {
                'message': (
                    'Si el correo está registrado, te enviamos un enlace '
                    'para crear una nueva contraseña.'
                )
            }
        )


class PasswordResetConfirmView(APIView):
    throttle_classes = [PasswordResetConfirmThrottle]

    def post(self, request):
        raw_token = request.data.get('token') or ''
        new_password = request.data.get('new_password') or ''
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        try:
            reset = PasswordResetToken.objects.select_related('user').get(
                token_hash=token_hash
            )
        except PasswordResetToken.DoesNotExist:
            return Response(
                {'error': 'El enlace no es válido o ya venció. Pide uno nuevo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not reset.is_valid():
            return Response(
                {'error': 'El enlace no es válido o ya venció. Pide uno nuevo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            validate_password(new_password, user=reset.user)
        except ValidationError as exc:
            return Response(
                {'error': ' '.join(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = reset.user
        user.set_password(new_password)
        user.save(update_fields=['password'])
        reset.used_at = timezone.now()
        reset.save(update_fields=['used_at'])
        # Close existing API sessions after a password reset.
        Token.objects.filter(user=user).delete()
        return Response(
            {'message': 'Contraseña actualizada. Ya puedes iniciar sesión.'}
        )
