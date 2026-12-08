from rest_framework import generics, permissions
from .models import Restaurant, MenuItem
from .serializers import RestaurantSerializer, MenuItemSerializer


# Public list: any client can see all restaurants.
# No login required. Used by the client catalog page.
class RestaurantListView(generics.ListAPIView):
    queryset = Restaurant.objects.all().order_by('name')
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.AllowAny]


# Public detail: any client can see one restaurant with its menu.
# No login required. Used when the client clicks a card.
class RestaurantDetailView(generics.RetrieveAPIView):
    queryset = Restaurant.objects.all()
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.AllowAny]


# Private view: only the logged-in owner can see and edit
# their own restaurant. Used by the restaurant dashboard page.
class MyRestaurantView(generics.RetrieveUpdateAPIView):
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Function: returns the restaurant of the logged-in user.
    # A owner can only access their own restaurant, never another one.
    def get_object(self):
        return Restaurant.objects.get(owner=self.request.user)


# Private list: only the logged-in owner can see and add
# menu items for their own restaurant.
class MyMenuItemListView(generics.ListCreateAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Function: returns only the menu items of the owner's restaurant.
    def get_queryset(self):
        restaurant = Restaurant.objects.get(owner=self.request.user)
        return MenuItem.objects.filter(restaurant=restaurant)

    # Function: when creating a dish, attach it automatically
    # to the owner's restaurant. The owner does not send the id.
    def perform_create(self, serializer):
        restaurant = Restaurant.objects.get(owner=self.request.user)
        serializer.save(restaurant=restaurant)