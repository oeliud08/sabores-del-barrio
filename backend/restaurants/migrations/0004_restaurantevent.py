from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('restaurants', '0003_restaurant_photos'),
    ]

    operations = [
        migrations.CreateModel(
            name='RestaurantEvent',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('event_type', models.CharField(choices=[('detail_view', 'Vista de ficha'), ('whatsapp_click', 'Clic a WhatsApp'), ('order_intent', 'Pedido armado'), ('dish_quantity', 'Cantidad de platillo')], max_length=20)),
                ('quantity', models.PositiveIntegerField(default=1)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('menu_item', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='events', to='restaurants.menuitem')),
                ('restaurant', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='events', to='restaurants.restaurant')),
            ],
            options={
                'indexes': [models.Index(fields=['restaurant', 'event_type', 'created_at'], name='restaurants_restaur_9f2c1a_idx')],
            },
        ),
    ]
