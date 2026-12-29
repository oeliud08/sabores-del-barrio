from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('restaurants', '0008_order_orderitem'),
    ]

    operations = [
        migrations.AddField(
            model_name='order',
            name='customer_whatsapp',
            field=models.CharField(blank=True, max_length=20),
        ),
        migrations.AddField(
            model_name='order',
            name='delivery_address',
            field=models.CharField(blank=True, max_length=250),
        ),
        migrations.AddField(
            model_name='order',
            name='fulfillment',
            field=models.CharField(
                choices=[
                    ('delivery', 'Entrega a domicilio'),
                    ('pickup', 'Recoger en tienda'),
                ],
                default='pickup',
                max_length=20,
            ),
        ),
    ]
