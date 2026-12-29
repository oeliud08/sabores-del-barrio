from decimal import Decimal

from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import MenuItem, Order, Restaurant


class RestaurantOrderTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='owner', password='test-password'
        )
        self.other = User.objects.create_user(
            username='other', password='test-password'
        )
        self.restaurant = Restaurant.objects.create(
            owner=self.owner,
            name='Cocina Adriana',
            category='Fondita',
            address='Real Castilla',
            whatsapp='5212220000000',
            opens_at='09:00',
            closes_at='18:00',
            days='Lun, Mar',
            is_open=True,
        )
        self.item = MenuItem.objects.create(
            restaurant=self.restaurant,
            name='Coctel de camarones',
            price=Decimal('110.00'),
        )
        self.client = APIClient()

    def create_order(self):
        return self.client.post(
            f'/api/restaurants/{self.restaurant.id}/orders/',
            {
                'customer_name': 'María G.',
                'customer_whatsapp': '222 123 4567',
                'fulfillment': 'delivery',
                'delivery_address': 'Privada Roble 12',
                'note': 'Sin cebolla',
                'source': 'android',
                'items': [
                    {'menu_item_id': self.item.id, 'quantity': 2},
                ],
            },
            format='json',
        )

    def test_public_order_uses_server_price_and_total(self):
        response = self.create_order()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['total'], '220.00')
        self.assertEqual(response.data['status'], Order.Status.NEW)
        self.assertEqual(response.data['items'][0]['name'], self.item.name)
        self.assertEqual(response.data['customer_whatsapp'], '522221234567')

    def test_owner_can_list_and_advance_order(self):
        order_id = self.create_order().data['id']
        token = Token.objects.create(user=self.owner)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

        listed = self.client.get('/api/restaurants/my/orders/')
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.data[0]['id'], order_id)

        updated = self.client.patch(
            f'/api/restaurants/my/orders/{order_id}/',
            {'status': Order.Status.PREPARING},
            format='json',
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['status'], Order.Status.PREPARING)

    def test_other_owner_cannot_change_order(self):
        order_id = self.create_order().data['id']
        token = Token.objects.create(user=self.other)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
        response = self.client.patch(
            f'/api/restaurants/my/orders/{order_id}/',
            {'status': Order.Status.PREPARING},
            format='json',
        )
        self.assertEqual(response.status_code, 404)
