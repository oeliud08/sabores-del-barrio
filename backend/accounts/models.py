from django.db import models
import hashlib 
import secrets
from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone

class EmailVerificationToken(models.Model):
    # One confirmation token for one owner account.
    # The raw token only travels in the email link.
    # The database stores only its SHA-256 hash, like a password,
    # so a database leak does not give away usable links.
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='email_verification_tokens',
    )
    
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    
    @classmethod        
    def create_for_user(cls, user):
        # A new link invalidates every previous unused link.
        cls.objects.filter(user=user, used_at__isnull=True).delete()
        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        cls.objects.create(
            user = user,
            token_hash = token_hash,
            expires_at = timezone.now() + timedelta(hours=24),
        )
        return raw_token
    
    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()
        
    def __str__(self):
        return f"Confirmacion de correo - {self.user.email}"
    

class PasswordResetToken(models.Model):
    """Single-use password reset link; only its SHA-256 hash is stored."""

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='password_reset_tokens',
    )
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)

    @classmethod
    def create_for_user(cls, user):
        cls.objects.filter(user=user, used_at__isnull=True).delete()
        raw_token = secrets.token_urlsafe(32)
        cls.objects.create(
            user=user,
            token_hash=hashlib.sha256(raw_token.encode()).hexdigest(),
            expires_at=timezone.now() + timedelta(hours=1),
        )
        return raw_token

    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()

    def __str__(self):
        return f"Recuperar contraseña - {self.user.email}"
