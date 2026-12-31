from django.urls import path
from .views import (
    RestaurantListView,
    RestaurantDetailView,
    MyRestaurantView,
    MyRestaurantCreateView,
    MyMenuItemListView,
    MyMenuImportView,
    MyMenuItemDetailView,
    TrackRestaurantEventView,
    MyRestaurantStatsView,
    MyRestaurantPhotoUploadView,
    MyRestaurantPhotoDeleteView,
    MyRestaurantPhotoCoverView,
    MyMenuItemPhotoView,
    CreateRestaurantOrderView,
    MyRestaurantOrdersView,
    MyRestaurantOrderDetailView,
    MyDeviceTokenView,
)

# URL patterns for the restaurants API.
# Order matters: 'my/' must come before '<int:pk>/'.
urlpatterns = [
    # Public list: GET /api/restaurants/
    path('', RestaurantListView.as_view(), name='restaurant-list'),
    # Private create: POST /api/restaurants/my/create/
    path('my/create/', MyRestaurantCreateView.as_view(), name='my-restaurant-create'),
    # Private: GET / PUT /api/restaurants/my/
    path('my/', MyRestaurantView.as_view(), name='my-restaurant'),
    # Private menu: GET / POST /api/restaurants/my/menu/
    path('my/menu/', MyMenuItemListView.as_view(), name='my-menu'),
    path('my/menu/import/', MyMenuImportView.as_view(), name='my-menu-import'),
    # Public detail: GET /api/restaurants/1/
    # Private menu item: GET / PUT / PATCH / DELETE /api/restaurants/my/menu/1/
    path('my/menu/<int:pk>/', MyMenuItemDetailView.as_view(), name='my-menu-detail'),
    # Private dish photo: POST/DELETE /api/restaurants/my/menu/1/photo/
    path('my/menu/<int:pk>/photo/', MyMenuItemPhotoView.as_view(), name='my-menu-photo'),
    # Private Panel stats: GET /api/restaurants/my/stats/
    path('my/stats/', MyRestaurantStatsView.as_view(), name='my-stats'),
    # Private order inbox: GET /api/restaurants/my/orders/
    path('my/orders/', MyRestaurantOrdersView.as_view(), name='my-orders'),
    # Private order status: PATCH /api/restaurants/my/orders/1/
    path('my/orders/<int:pk>/', MyRestaurantOrderDetailView.as_view(), name='my-order-detail'),
    # Private FCM token: POST/DELETE /api/restaurants/my/device-token/
    path('my/device-token/', MyDeviceTokenView.as_view(), name='my-device-token'),
    # Public anonymous events: POST /api/restaurants/1/events/
    path('<int:pk>/events/', TrackRestaurantEventView.as_view(), name='restaurant-events'),
    # Public order: POST /api/restaurants/1/orders/
    path('<int:pk>/orders/', CreateRestaurantOrderView.as_view(), name='restaurant-orders'),
    path('<int:pk>/', RestaurantDetailView.as_view(), name='restaurant-detail'),
    # Private photos: POST /api/restaurants/my/photos/
    path('my/photos/', MyRestaurantPhotoUploadView.as_view(), name='my-photo-upload'),
    # Private photo delete: DELETE /api/restaurants/my/photos/1/
    path('my/photos/<int:pk>/', MyRestaurantPhotoDeleteView.as_view(), name='my-photo-delete'),
    # Private cover selection: POST /api/restaurants/my/photos/1/cover/
    path('my/photos/<int:pk>/cover/', MyRestaurantPhotoCoverView.as_view(), name='my-photo-cover'),
    
]