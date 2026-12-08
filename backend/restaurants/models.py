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
    photos = models.JSONField(default=list, blank=True)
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
    is_daily_special = models.BooleanField(default=False)
    is_available = models.BooleanField(default=True)
    is_sold_out = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    # Function: returns the dish name as text.
    # Django uses it in the admin and in the shell,
    # instead of showing "MenuItem object (1)".
    def __str__(self):
        return self.name