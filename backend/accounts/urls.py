# URL routes for owner authentication.
from django.urls import path

from .views import (
    LoginView,
    RegisterView,
    ResendVerificationView,
    VerifyEmailView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('verify-email/', VerifyEmailView.as_view(), name='verify-email'),
    path(
        'resend-verification/',
        ResendVerificationView.as_view(),
        name='resend-verification',
    ),
]