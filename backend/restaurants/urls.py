from django.urls import path
from .views import (
    RestaurantListView,
    RestaurantDetailView,
    MyRestaurantView,
    MyMenuItemListView,
)

# URL patterns for the restaurants API.
# Order matters: 'my/' must come before '<int:pk>/'.
urlpatterns = [
    # Public list: GET /api/restaurants/
    path('', RestaurantListView.as_view(), name='restaurant-list'),
    # Private: GET / PUT /api/restaurants/my/
    path('my/', MyRestaurantView.as_view(), name='my-restaurant'),
    # Private menu: GET / POST /api/restaurants/my/menu/
    path('my/menu/', MyMenuItemListView.as_view(), name='my-menu'),
    # Public detail: GET /api/restaurants/1/
    path('<int:pk>/', RestaurantDetailView.as_view(), name='restaurant-detail'),
]