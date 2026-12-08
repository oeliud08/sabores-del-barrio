from django.contrib import admin
from django.urls import path, include

# Main URL patterns for the project.
# 'api/restaurants/' includes all URLs from the restaurants app.
urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/restaurants/', include('restaurants.urls')),
]