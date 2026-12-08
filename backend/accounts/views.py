# Registration and login views for restaurant owners.
# Both return a token; the frontend stores it and sends it as
# "Authorization: Token <token>" on private requests.
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import RegisterSerializer


class RegisterView(APIView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {'username': user.username, 'token': token.key},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    def post(self, request):
        # Login by email, as shown in the reference design.
        # Django still authenticates by username, so look the user up by email first.
        email = request.data.get('email')
        password = request.data.get('password')
        try:
            user_obj = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'error': 'Correo o contraseña incorrectos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = authenticate(username=user_obj.username, password=password)
        if user is None:
            return Response(
                {'error': 'Correo o contraseña incorrectos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'username': user.username, 'token': token.key})