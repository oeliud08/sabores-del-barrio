from django.db import models
from django.contrib.auth.models import User


class Restaurant(models.Model):
    # A restaurant belongs to one owner (a User).
    # One owner can have many restaurants.
    # If the owner is deleted, their restaurants are deleted too.
    owner = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='restaurants'
    )
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=50)
    address = models.CharField(max_length=200)
    # Fixed location, captured once when the store is created.
    # It can only be changed while the store is closed (is_open=False).
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    location_label = models.CharField(max_length=100, blank=True)
    # Cover photos as a list of image data URLs, sent inside the
    # restaurant JSON. Single source of truth: the client and the panel
    # both read them from the API, no localStorage copies.
    #TODO: delete line below 
    #! photos = models.JSONField(default=list, blank=True)
    whatsapp = models.CharField(max_length=20)
    email = models.EmailField(blank=True)
    opens_at = models.TimeField()
    closes_at = models.TimeField()
    days = models.CharField(
        max_length=50, help_text='Ejemplo: Vie, Sáb, Dom'
    )
    delivery_info = models.CharField(max_length=100, blank=True)
    payment_methods = models.CharField(max_length=100, blank=True)
    is_open = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    # Function: returns the restaurant name as text.
    # Django uses it in the admin and in the shell,
    # instead of showing "Restaurant object (1)".
    def __str__(self):
        return self.name


class MenuItem(models.Model):
    # A menu item belongs to one restaurant.
    # One restaurant can have many menu items.
    # If the restaurant is deleted, its menu items are deleted too.
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name='menu_items'
    )
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=7, decimal_places=2)
    # Dish photo shown to clients in the menu. Optional: dishes
    # without one render a placeholder of the same size.
    image = models.ImageField(upload_to='menu/%Y/%m/', blank=True, null=True)
    is_daily_special = models.BooleanField(default=False)
    is_available = models.BooleanField(default=True)
    is_sold_out = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    # Function: returns the dish name as text.
    # Django uses it in the admin and in the shell,
    # instead of showing "MenuItem object (1)".
    def __str__(self):
        return self.name

class RestaurantEvent(models.Model):
    # Anonymous activity counters for the owner Panel.
    # No personal data is stored: no name, no phone, no IP.
    # detail_view: a client opened the restaurant detail.
    # whatsapp_click: a client tapped a WhatsApp button.
    # order_intent: a client sent an armed order (items selected)
    #   to WhatsApp from the detail. It is NOT a confirmed sale:
    #   the order is arranged inside WhatsApp, outside the page.
    # dish_quantity: units of one dish inside an armed order,
    #   used to find the most-ordered dish.
    class Type(models.TextChoices):
        DETAIL_VIEW = 'detail_view', 'Vista de ficha'
        WHATSAPP_CLICK = 'whatsapp_click', 'Clic a WhatsApp'
        ORDER_INTENT = 'order_intent', 'Pedido armado'
        DISH_QUANTITY = 'dish_quantity', 'Cantidad de platillo'

    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name='events'
    )
    menu_item = models.ForeignKey(
        MenuItem, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='events',
    )
    event_type = models.CharField(max_length=20, choices=Type.choices)
    quantity = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        indexes = [
            models.Index(fields=['restaurant', 'event_type', 'created_at']),
        ]

    def __str__(self):
        return f'{self.restaurant.name} · {self.event_type}'
    
class RestaurantPhoto(models.Model):
    # One cover photo of a restaurant, stored as a real file.
    # position 0 is the cover (Portada) shown first in the catalog.
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name='photo_files'
    )
    image = models.ImageField(upload_to='restaurants/%Y/%m/')
    position = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['position', 'id']

    def __str__(self):
        return f'{self.restaurant.name} photo {self.position}'


class Order(models.Model):
    # A real order armed in Sabores and also sent to the restaurant
    # through WhatsApp. The restaurant manages it from Pedidos.
    class Status(models.TextChoices):
        NEW = 'new', 'Nuevo'
        PREPARING = 'preparing', 'Preparando'
        READY = 'ready', 'Listo'
        DELIVERED = 'delivered', 'Entregado'
        CANCELLED = 'cancelled', 'Cancelado'

    class Source(models.TextChoices):
        ANDROID = 'android', 'Android'
        WEB = 'web', 'Web'

    class Fulfillment(models.TextChoices):
        DELIVERY = 'delivery', 'Entrega a domicilio'
        PICKUP = 'pickup', 'Recoger en tienda'

    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name='orders'
    )
    customer_name = models.CharField(max_length=120, blank=True)
    customer_whatsapp = models.CharField(max_length=20, blank=True)
    fulfillment = models.CharField(
        max_length=20,
        choices=Fulfillment.choices,
        default=Fulfillment.PICKUP,
    )
    delivery_address = models.CharField(max_length=250, blank=True)
    note = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.NEW, db_index=True
    )
    source = models.CharField(
        max_length=20, choices=Source.choices, default=Source.WEB
    )
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['restaurant', 'status', 'created_at']),
        ]

    def __str__(self):
        return f'Pedido #{self.pk} · {self.restaurant.name}'


class OrderItem(models.Model):
    # Snapshot of one dish at order time. Name and price are copied so
    # later menu edits do not rewrite an old order.
    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name='items'
    )
    menu_item = models.ForeignKey(
        MenuItem, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='order_items',
    )
    name = models.CharField(max_length=100)
    unit_price = models.DecimalField(max_digits=7, decimal_places=2)
    quantity = models.PositiveSmallIntegerField()

    @property
    def line_total(self):
        return self.unit_price * self.quantity

    def __str__(self):
        return f'{self.quantity} x {self.name}'
    
class OwnerDeviceToken(models.Model):
    # One Firebase token per phone signed in as a restaurant owner.
    # The same owner can register several phones.
    class Platform(models.TextChoices):
        ANDROID = 'android', 'Android'

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='device_tokens',
    )
    token = models.CharField(max_length=255, unique=True)
    platform = models.CharField(
        max_length=20,
        choices=Platform.choices,
        default=Platform.ANDROID,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['user', 'is_active']),
        ]

    def __str__(self):
        return f'{self.user.username} · {self.platform} · {self.token[:12]}…'
