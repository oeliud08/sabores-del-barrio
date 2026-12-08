from rest_framework import serializers
from .models import Restaurant, MenuItem


# Converts a MenuItem model into JSON for React.
# Fields: the data React will receive for each dish.
class MenuItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = [
            'id', 'name', 'description', 'price',
            'is_daily_special', 'is_available', 'is_sold_out',
        ]


# Converts a Restaurant model into JSON for React.
# menu_items: the nested list of dishes for this restaurant.
# read_only: React receives the menu, it does not send it here.
# owner: read-only, the backend sets it from the logged-in user.
# The frontend must NOT send owner.
class RestaurantSerializer(serializers.ModelSerializer):
    menu_items = MenuItemSerializer(many=True, read_only=True)

    class Meta:
        model = Restaurant
        fields = [
        'id',
        'owner',
        'name',
        'description',
        'category',
        'address',
        'latitude',
        'longitude',
        'location_label',
        'photos',
        'whatsapp',
        'email',
        'opens_at',
        'closes_at',
        'days',
        'delivery_info',
        'payment_methods',
        'is_open',
        'created_at',
        'menu_items',
    ]
        read_only_fields = ['owner', 'created_at']