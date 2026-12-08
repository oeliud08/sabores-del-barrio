from django.contrib import admin
from .models import Restaurant, MenuItem


# Register Restaurant in the Django admin.
# list_display: columns shown in the list.
# search_fields: fields you can search by.
# list_filter: filters shown on the right side.
@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'is_open', 'created_at')
    search_fields = ('name', 'category')
    list_filter = ('category', 'is_open')


# Register MenuItem in the Django admin.
@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = (
        'name', 'restaurant', 'price',
        'is_daily_special', 'is_sold_out',
    )
    search_fields = ('name',)
    list_filter = ('is_daily_special', 'is_sold_out')