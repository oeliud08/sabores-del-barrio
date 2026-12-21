# Serializer for owner registration.
# The account is created INACTIVE. It only becomes active when
# the owner confirms the email link. No session token is given here.
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password']

    def validate_username(self, value):
        # Django usernames cannot contain spaces. Say it in Spanish
        # instead of the default English validator message.
        username = value.strip()
        if any(char.isspace() for char in username):
            raise serializers.ValidationError(
                'El usuario va todo junto, sin espacios. '
                'Ejemplo: camaronloco'
            )
        return username

    def validate_email(self, value):
        # One email, one account. Stored in lowercase so
        # Ana@Correo.com and ana@correo.com are the same account.
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                'Este correo ya está registrado. Inicia sesión o confirma tu correo.'
            )
        return email

    def validate(self, attrs):
        # Run the password validators configured in settings:
        # minimum length, not common, not only numbers, and not
        # too similar to the username or email.
        candidate = User(
            username=attrs.get('username', ''),
            email=attrs.get('email', ''),
        )
        try:
            validate_password(attrs['password'], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                {'password': list(exc.messages)}
            )
        return attrs

    def create(self, validated_data):
        # create_user hashes the password; never store it in plain text.
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
        )
        user.is_active = False
        user.save(update_fields=['is_active'])
        return user