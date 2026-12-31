from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import MenuItem, Order, OwnerDeviceToken, Restaurant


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

    def create_order(self, customer_whatsapp='222 123 4567'):
        return self.client.post(
            f'/api/restaurants/{self.restaurant.id}/orders/',
            {
                'customer_name': 'María G.',
                'customer_whatsapp': customer_whatsapp,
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

    @patch('restaurants.views.send_new_order_notification')
    def test_order_sends_push_after_commit(self, send_push):
        with self.captureOnCommitCallbacks(execute=True):
            response = self.create_order()

        self.assertEqual(response.status_code, 201)
        send_push.assert_called_once_with(response.data['id'])

    def test_order_accepts_optional_52_country_code(self):
        response = self.create_order('+52 222-123-4567')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['customer_whatsapp'], '522221234567')

    def test_order_rejects_whatsapp_without_10_national_digits(self):
        for number in ('222123456', '22212345678', '+5212221234567'):
            with self.subTest(number=number):
                response = self.create_order(number)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.data['error'],
                    'Ingresa un número válido de 10 dígitos',
                )
        self.assertEqual(Order.objects.count(), 0)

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


class MenuImportTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username='menu-owner')
        self.restaurant = Restaurant.objects.create(
            owner=self.owner,
            name='Pozolería Ejemplo',
            category='Pozolería',
            address='Real Castilla',
            whatsapp='5212220000000',
            opens_at='09:00',
            closes_at='18:00',
            days='Lun, Mar',
        )
        MenuItem.objects.create(
            restaurant=self.restaurant,
            name='Pozole grande',
            price=Decimal('95.00'),
        )
        self.client = APIClient()
        token = Token.objects.create(user=self.owner)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

    def test_import_creates_reviewed_items_and_skips_duplicates(self):
        response = self.client.post(
            '/api/restaurants/my/menu/import/',
            {
                'items': [
                    {'name': 'Pozole grande', 'price': '95.00'},
                    {
                        'name': 'Pozole chico',
                        'description': 'Porción individual',
                        'price': '70.00',
                    },
                    {'name': 'Agua de jamaica', 'price': 30},
                    {'name': 'Agua de jamaica', 'price': '30.00'},
                ]
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['created_count'], 2)
        self.assertEqual(response.data['skipped_count'], 2)
        self.assertEqual(self.restaurant.menu_items.count(), 3)

    def test_import_rejects_invalid_price_without_creating_anything(self):
        response = self.client.post(
            '/api/restaurants/my/menu/import/',
            {
                'items': [
                    {'name': 'Tostada', 'price': '45.00'},
                    {'name': 'Precio roto', 'price': 'gratis'},
                ]
            },
            format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.restaurant.menu_items.count(), 1)

    def test_import_requires_authentication(self):
        self.client.credentials()
        response = self.client.post(
            '/api/restaurants/my/menu/import/',
            {'items': [{'name': 'Tostada', 'price': '45.00'}]},
            format='json',
        )
        self.assertEqual(response.status_code, 401)

class OwnerDeviceTokenTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username='device-owner')
        self.other = User.objects.create_user(username='device-other')
        self.client = APIClient()
        token = Token.objects.create(user=self.owner)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
        self.device_token = 'fcm-token-de-prueba-con-longitud-suficiente'

    def register(self):
        return self.client.post(
            '/api/restaurants/my/device-token/',
            {'token': self.device_token, 'platform': 'android'},
            format='json',
        )

    def test_owner_registers_phone_once(self):
        first = self.register()
        second = self.register()

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(OwnerDeviceToken.objects.count(), 1)
        self.assertTrue(OwnerDeviceToken.objects.get().is_active)

    def test_same_phone_moves_to_new_owner(self):
        self.register()
        self.client.credentials(
            HTTP_AUTHORIZATION=f'Token {Token.objects.create(user=self.other).key}'
        )

        response = self.register()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(OwnerDeviceToken.objects.get().user, self.other)

    def test_logout_deactivates_only_own_phone(self):
        self.register()

        response = self.client.delete(
            '/api/restaurants/my/device-token/',
            {'token': self.device_token},
            format='json',
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(OwnerDeviceToken.objects.get().is_active)

    def test_device_token_requires_authentication(self):
        self.client.credentials()

        response = self.register()

        self.assertEqual(response.status_code, 401)
        self.assertEqual(OwnerDeviceToken.objects.count(), 0)


class NewOrderPushTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username='push-owner')
        self.restaurant = Restaurant.objects.create(
            owner=self.owner,
            name='Push Cocina',
            category='Fondita',
            address='Real Castilla',
            whatsapp='5212220000000',
            opens_at='09:00',
            closes_at='18:00',
            days='Lun, Mar',
            is_open=True,
        )
        self.order = Order.objects.create(
            restaurant=self.restaurant,
            customer_name='María G.',
            customer_whatsapp='522221234567',
            fulfillment=Order.Fulfillment.DELIVERY,
            total=Decimal('245.00'),
        )
        self.device = OwnerDeviceToken.objects.create(
            user=self.owner,
            token='fcm-token-de-prueba-con-longitud-suficiente',
        )

    def test_unregistered_phone_is_deactivated(self):
        from .notifications import send_new_order_notification

        class UnregisteredError(Exception):
            pass

        class SenderIdMismatchError(Exception):
            pass

        captured = {}

        def fake_send(message, app=None):
            captured['message'] = message
            return SimpleNamespace(
                responses=[SimpleNamespace(exception=UnregisteredError())],
                success_count=0,
                failure_count=1,
            )

        fake_messaging = SimpleNamespace(
            MulticastMessage=lambda **kwargs: SimpleNamespace(**kwargs),
            AndroidConfig=lambda **kwargs: SimpleNamespace(**kwargs),
            send_each_for_multicast=fake_send,
            UnregisteredError=UnregisteredError,
            SenderIdMismatchError=SenderIdMismatchError,
        )
        fake_firebase_admin = SimpleNamespace(messaging=fake_messaging)

        with patch.dict('sys.modules', {'firebase_admin': fake_firebase_admin}):
            with patch(
                'restaurants.notifications._get_firebase_app',
                return_value=object(),
            ):
                sent = send_new_order_notification(self.order.id)

        self.assertEqual(sent, 0)
        self.device.refresh_from_db()
        self.assertFalse(self.device.is_active)
        self.assertEqual(captured['message'].data['type'], 'new_order')
        self.assertEqual(captured['message'].data['total'], '$245.00')
        self.assertEqual(
            captured['message'].data['fulfillment'],
            'Entrega a domicilio',
        )
        self.assertEqual(captured['message'].android.priority, 'high')
