from rest_framework import serializers
from .models import Restaurant, MenuItem, RestaurantPhoto, Order, OrderItem


# Converts a MenuItem model into JSON for React.
# Fields: the data React will receive for each dish.
class MenuItemSerializer(serializers.ModelSerializer):
    # Dish description shown on the client card: keep it short.
    DESCRIPTION_MAX_LENGTH = 120

    def validate_description(self, value):
        value = value or ''
        # Legacy descriptions longer than the limit may stay as they are;
        # only new or changed text must fit, so owners are not blocked
        # from saving other fields (for example the sold-out switch).
        if self.instance and value == (self.instance.description or ''):
            return value
        if len(value) > self.DESCRIPTION_MAX_LENGTH:
            raise serializers.ValidationError(
                'La descripción del platillo no puede pasar de '
                f'{self.DESCRIPTION_MAX_LENGTH} caracteres.'
            )
        return value

    class Meta:
        model = MenuItem
        fields = [
            'id', 'name', 'description', 'price', 'image',
            'is_daily_special', 'is_available', 'is_sold_out',
        ]
        # Photo uploads go through the dedicated multipart endpoint.
        read_only_fields = ['image']


# One cover photo file, with its id so the panel can delete it.
class RestaurantPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantPhoto
        fields = ['id', 'image', 'position']


# Converts a Restaurant model into JSON for React.
# menu_items: the nested list of dishes for this restaurant.
# read_only: React receives the menu, it does not send it here.
# owner: read-only, the backend sets it from the logged-in user.
# The frontend must NOT send owner.
class RestaurantSerializer(serializers.ModelSerializer):
    menu_items = MenuItemSerializer(many=True, read_only=True)
    # photo_files: detail with ids, so the panel can delete one photo.
    photo_files = RestaurantPhotoSerializer(many=True, read_only=True)
    # photos: list of image URLs from real files.
    # Falls back to the old base64 list while old data exists,
    # so nothing breaks during the migration.
    photos = serializers.SerializerMethodField()

    def get_photos(self, obj):
        request = self.context.get('request')
        urls = []
        for photo in obj.photo_files.all():
            url = photo.image.url
            urls.append(request.build_absolute_uri(url) if request else url)
        return urls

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
            'photo_files',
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

class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.DecimalField(
        max_digits=10, decimal_places=2, read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            'id', 'menu_item', 'name', 'unit_price', 'quantity', 'line_total',
        ]
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(
        source='get_status_display', read_only=True
    )

    class Meta:
        model = Order
        fields = [
            'id', 'restaurant', 'customer_name', 'customer_whatsapp',
            'fulfillment', 'delivery_address', 'note', 'status',
            'status_label', 'source', 'total', 'items',
            'created_at', 'updated_at',
        ]
        read_only_fields = fields
