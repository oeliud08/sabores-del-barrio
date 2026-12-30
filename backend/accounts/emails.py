# Confirmation email for new owner accounts.
# In development Django prints this email in the terminal
# (console email backend). In production it will use SMTP.

from django.conf import settings
from django.core.mail import send_mail

from .models import EmailVerificationToken, PasswordResetToken

def send_verification_email(user):
    raw_token = EmailVerificationToken.create_for_user(user)
    link = f"{settings.FRONTEND_RESTAURANTE_URL}/?verify_token={raw_token}"
    send_mail(
        subject= "Confirma tu correo · Sabores del Barrio",
        message=(
            'Hola,\n\n'
            'Te registraste en Sabores del Barrio con este correo.\n'
            'Confirma tu cuenta abriendo este enlace:\n\n'
            f'{link}\n\n'
            'El enlace vence en 24 horas y solo se puede usar una vez.\n'
            'Si no fuiste tú, ignora este correo.\n\n'
            'Sabores del Barrio'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )    

def send_password_reset_email(user):
    raw_token = PasswordResetToken.create_for_user(user)
    link = f"{settings.FRONTEND_RESTAURANTE_URL}/?reset_token={raw_token}"
    send_mail(
        subject="Recupera tu contraseña · Sabores del Barrio",
        message=(
            'Hola,\n\n'
            'Pediste recuperar tu contraseña de Sabores del Barrio.\n'
            'Crea una nueva abriendo este enlace:\n\n'
            f'{link}\n\n'
            'El enlace vence en 1 hora y solo se puede usar una vez.\n'
            'Si no fuiste tú, ignora este correo; tu contraseña no cambiará.\n\n'
            'Sabores del Barrio'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
