from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from .models import Restaurant, MenuItem
from .serializers import RestaurantSerializer, MenuItemSerializer
from django.http import Http404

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


# Private create: the logged-in owner creates their first restaurant.
# Location (latitude/longitude/location_label) is captured here and fixed.
class MyRestaurantCreateView(generics.CreateAPIView):
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Function: attach the owner automatically; one restaurant per owner.
    def perform_create(self, serializer):
        if Restaurant.objects.filter(owner=self.request.user).exists():
            raise serializers.ValidationError('Ya tienes un restaurante dado de alta.')
        serializer.save(owner=self.request.user)


# Private view: only the logged-in owner can see and edit
# their own restaurant. Used by the restaurant dashboard page.
# Private view: the logged-in owner sees and updates only their own restaurant.
class MyRestaurantView(generics.RetrieveUpdateAPIView):
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Function: returns the restaurant of the logged-in owner.
    # If the owner has no restaurant yet, return 404, not 500.
    # The dashboard uses that 404 to show the create-restaurant form.
    def get_object(self):
        try:
            return Restaurant.objects.get(owner=self.request.user)
        except Restaurant.DoesNotExist:
            raise Http404('Aún no tienes un restaurante dado de alta.')

    # Function: update the restaurant, but block location changes
    # while the store is open. Location can only change when closed.
    def update(self, request, *args, **kwargs):
        restaurant = self.get_object()
        # Block only a REAL location change while the store is open.
        # Sending the same coordinates back is not a change: the dashboard
        # toggle and the edit form both send the full restaurant, and that
        # used to fail with 400 every time the owner tried to close.
        if restaurant.is_open:
            for field in ('latitude', 'longitude'):
                if field in request.data and request.data[field] not in (None, ''):
                    try:
                        changed = float(request.data[field]) != float(getattr(restaurant, field) or 0)
                    except (TypeError, ValueError):
                        changed = True
                    if changed:
                        return Response(
                            {'error': 'La ubicación está fijada. Solo se puede cambiar cuando la tienda está cerrada.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )
        return super().update(request, *args, **kwargs)


# Private list: only the logged-in owner can see and add
# menu items for their own restaurant.
# Private list: only the logged-in owner can see and add
# menu items for their own restaurant.
class MyMenuItemListView(generics.ListCreateAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Function: returns only the menu items of the owner's restaurant.
    # If the owner has no restaurant yet, return an empty list, not a 500.
    def get_queryset(self):
        try:
            restaurant = Restaurant.objects.get(owner=self.request.user)
        except Restaurant.DoesNotExist:
            return MenuItem.objects.none()
        return MenuItem.objects.filter(restaurant=restaurant)

    # Function: when creating a dish, attach it automatically
    # to the owner's restaurant. The owner does not send the id.
    def perform_create(self, serializer):
        try:
            restaurant = Restaurant.objects.get(owner=self.request.user)
        except Restaurant.DoesNotExist:
            raise serializers.ValidationError('Primero crea tu restaurante.')
        serializer.save(restaurant=restaurant)
        
# Private detail: only the logged-in owner can edit or delete
# one menu item from their own restaurant.
class MyMenuItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    # Function: only items of the owner's restaurant can be edited/deleted.
    # An owner can never edit another restaurant's dishes.
    def get_queryset(self):
        try:
            restaurant = Restaurant.objects.get(owner=self.request.user)
        except Restaurant.DoesNotExist:
            return MenuItem.objects.none()
        return MenuItem.objects.filter(restaurant=restaurant)