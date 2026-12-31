from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from .models import Restaurant, MenuItem, RestaurantEvent
from .serializers import RestaurantSerializer, MenuItemSerializer
from django.http import Http404
from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.views import APIView
from datetime import timedelta
from io import BytesIO
from django.core.files.base import ContentFile
from PIL import Image
from .models import (
    Restaurant,
    MenuItem,
    RestaurantEvent,
    RestaurantPhoto,
    Order,
    OrderItem,
    OwnerDeviceToken,
)
from .notifications import send_new_order_notification
from .serializers import (
    RestaurantSerializer,
    MenuItemSerializer,
    RestaurantPhotoSerializer,
    OrderSerializer,
)
import math
import re
import unicodedata
from decimal import Decimal, InvalidOperation

#? Public list: any client can see all restaurants.
#! No login required. Used by the client catalog page.
class RestaurantListView(generics.ListAPIView):
    queryset = (
        Restaurant.objects.all()
        .prefetch_related('menu_items', 'photo_files')
        .order_by('name')
    )
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.AllowAny]


# Public detail: any client can see one restaurant with its menu.
# No login required. Used when the client clicks a card.
class RestaurantDetailView(generics.RetrieveAPIView):
    queryset = Restaurant.objects.all().prefetch_related('menu_items', 'photo_files')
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
            return (
                Restaurant.objects.prefetch_related('menu_items', 'photo_files')
                .get(owner=self.request.user)
            )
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
            new_lat = request.data.get('latitude')
            new_lon = request.data.get('longitude')
            if new_lat not in (None, '') and new_lon not in (None, ''):
            # Haversine distance in km between the saved location
            # and the new one. Tolerance is 1 km: GPS jitter of a
            # few metres must not count as moving the store.
                old_lat = float(restaurant.latitude or 0)
                old_lon = float(restaurant.longitude or 0)
                lat1, lon1 = math.radians(old_lat), math.radians(old_lon)
                lat2, lon2 = math.radians(float(new_lat)), math.radians(float(new_lon))
                dlat = lat2 - lat1
                dlon = lon2 - lon1
                a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
                distance_km = 2 * 6371 * math.asin(math.sqrt(a))
                if distance_km > 1:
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


class MyMenuImportView(APIView):
    """Bulk-create owner-confirmed dishes detected from a menu photo.

    The Android app performs OCR on the phone and sends only the dishes the
    owner reviewed. Existing dishes are never deleted or replaced.
    """

    permission_classes = [permissions.IsAuthenticated]
    MAX_ITEMS = 100

    @staticmethod
    def _normalized_name(value):
        text = unicodedata.normalize('NFKD', value)
        text = ''.join(ch for ch in text if not unicodedata.combining(ch))
        return re.sub(r'[^a-z0-9]+', ' ', text.lower()).strip()

    def post(self, request):
        try:
            restaurant = Restaurant.objects.get(owner=request.user)
        except Restaurant.DoesNotExist:
            raise Http404('Aún no tienes un restaurante dado de alta.')

        items = request.data.get('items')
        if not isinstance(items, list) or not items:
            return Response(
                {'error': 'Envía al menos un platillo para importar.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(items) > self.MAX_ITEMS:
            return Response(
                {'error': f'Solo se pueden importar {self.MAX_ITEMS} platillos por vez.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cleaned = []
        for index, entry in enumerate(items, start=1):
            if not isinstance(entry, dict):
                return Response(
                    {'error': f'El platillo {index} no tiene un formato válido.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            name = re.sub(r'\s+', ' ', str(entry.get('name') or '')).strip()
            description = re.sub(
                r'\s+', ' ', str(entry.get('description') or '')
            ).strip()
            try:
                price = Decimal(str(entry.get('price'))).quantize(Decimal('0.01'))
            except (InvalidOperation, TypeError, ValueError):
                price = None
            if len(name) < 2 or len(name) > 100:
                return Response(
                    {'error': f'Revisa el nombre del platillo {index}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if len(description) > MenuItemSerializer.DESCRIPTION_MAX_LENGTH:
                return Response(
                    {'error': f'La descripción del platillo {index} es demasiado larga.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if price is None or price <= 0 or price > Decimal('99999.99'):
                return Response(
                    {'error': f'Revisa el precio del platillo {index}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            cleaned.append(
                {
                    'name': name,
                    'description': description,
                    'price': price,
                    'is_daily_special': bool(entry.get('is_daily_special')),
                }
            )

        existing = {
            (self._normalized_name(item.name), item.price)
            for item in restaurant.menu_items.all()
        }
        seen = set()
        to_create = []
        skipped = []
        for item in cleaned:
            key = (self._normalized_name(item['name']), item['price'])
            if key in existing or key in seen:
                skipped.append(item['name'])
                continue
            seen.add(key)
            to_create.append(MenuItem(restaurant=restaurant, **item))

        with transaction.atomic():
            created = MenuItem.objects.bulk_create(to_create)

        return Response(
            {
                'created_count': len(created),
                'skipped_count': len(skipped),
                'skipped_duplicates': skipped,
                'items': MenuItemSerializer(
                    created, many=True, context={'request': request}
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )

# Public event tracking for the owner Panel. The client page posts
# anonymous events: detail views, WhatsApp clicks and armed orders.
# No personal data is accepted or stored here.
class TrackRestaurantEventView(APIView):
    permission_classes = [permissions.AllowAny]

    CLIENT_TYPES = {
        RestaurantEvent.Type.DETAIL_VIEW,
        RestaurantEvent.Type.WHATSAPP_CLICK,
        RestaurantEvent.Type.ORDER_INTENT,
    }

    def post(self, request, pk):
        restaurant = get_object_or_404(Restaurant, pk=pk)
        event_type = request.data.get('type')
        if event_type not in self.CLIENT_TYPES:
            return Response(
                {'error': 'Tipo de evento no válido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        RestaurantEvent.objects.create(
            restaurant=restaurant, event_type=event_type,
        )
        # An armed order also records how many units of each dish
        # it carried, so the Panel can show the most-ordered dish.
        if event_type == RestaurantEvent.Type.ORDER_INTENT:
            items = request.data.get('items') or []
            if not isinstance(items, list):
                return Response(
                    {'error': 'items debe ser una lista.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for entry in items:
                try:
                    menu_item_id = int(entry.get('menu_item_id'))
                    quantity = int(entry.get('quantity'))
                except (AttributeError, TypeError, ValueError):
                    continue
                if quantity < 1 or quantity > 99:
                    continue
                menu_item = MenuItem.objects.filter(
                    pk=menu_item_id, restaurant=restaurant,
                ).first()
                if menu_item is None:
                    continue
                RestaurantEvent.objects.create(
                    restaurant=restaurant,
                    menu_item=menu_item,
                    event_type=RestaurantEvent.Type.DISH_QUANTITY,
                    quantity=quantity,
                )
        return Response({'ok': True}, status=status.HTTP_201_CREATED)


# Private Panel stats: only the logged-in owner, only their
# restaurant, last 7 days. order_intents are armed orders sent to
# WhatsApp, not confirmed sales.
class MyRestaurantStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            restaurant = Restaurant.objects.get(owner=request.user)
        except Restaurant.DoesNotExist:
            raise Http404('Aún no tienes un restaurante dado de alta.')
        since = timezone.now() - timedelta(days=7)
        events = RestaurantEvent.objects.filter(
            restaurant=restaurant, created_at__gte=since,
        )
        top_dish = (
            events.filter(
                event_type=RestaurantEvent.Type.DISH_QUANTITY,
                menu_item__isnull=False,
            )
            .values('menu_item__name')
            .annotate(total=Sum('quantity'))
            .order_by('-total')
            .first()
        )
        return Response({
            'days': 7,
            'detail_views': events.filter(
                event_type=RestaurantEvent.Type.DETAIL_VIEW,
            ).count(),
            'whatsapp_clicks': events.filter(
                event_type=RestaurantEvent.Type.WHATSAPP_CLICK,
            ).count(),
            'order_intents': events.filter(
                event_type=RestaurantEvent.Type.ORDER_INTENT,
            ).count(),
            'top_dish': (
                {'name': top_dish['menu_item__name'],
                 'quantity': top_dish['total']}
                if top_dish else None
            ),
        })

# Private photo upload: the owner uploads ONE cover photo as a file.
# The image is resized and compressed on the server, then stored
# under media/. Max 3 photos per restaurant.
class MyRestaurantPhotoUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        restaurant = get_object_or_404(Restaurant, owner=request.user)
        if restaurant.photo_files.count() >= 3:
            return Response(
                {'error': 'Máximo 3 fotos por restaurante.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        uploaded = request.FILES.get('image')
        if not uploaded:
            return Response(
                {'error': 'Falta el archivo de imagen.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            image = Image.open(uploaded)
            image = image.convert('RGB')
        except Exception:
            return Response(
                {'error': 'El archivo no es una imagen válida.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        # Card/detail photos do not need 1200 px: 1000 px WebP is lighter.
        image.thumbnail((1000, 1000))
        buffer = BytesIO()
        image.save(buffer, format='WEBP', quality=78, method=6)
        position = restaurant.photo_files.count()
        photo = RestaurantPhoto(restaurant=restaurant, position=position)
        photo.image.save(
            f'restaurant-{restaurant.id}-{position}.webp',
            ContentFile(buffer.getvalue()),
            save=True,
        )
        serializer = RestaurantPhotoSerializer(
            photo, context={'request': request}
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# Private photo delete: only the owner can delete their own photo.
# The file is removed from disk too, and positions are re-numbered.
class MyRestaurantPhotoDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        photo = get_object_or_404(
            RestaurantPhoto, pk=pk, restaurant__owner=request.user
        )
        restaurant = photo.restaurant
        photo.image.delete(save=False)
        photo.delete()
        for index, remaining in enumerate(restaurant.photo_files.all()):
            remaining.position = index
            remaining.save(update_fields=['position'])
        return Response(status=status.HTTP_204_NO_CONTENT)


# Private cover selection: move one existing photo to position 0 and
# keep the relative order of the other photos. Owner only.
class MyRestaurantPhotoCoverView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        selected = get_object_or_404(
            RestaurantPhoto, pk=pk, restaurant__owner=request.user
        )
        restaurant = selected.restaurant
        with transaction.atomic():
            photos = list(restaurant.photo_files.all())
            ordered = [selected] + [
                photo for photo in photos if photo.pk != selected.pk
            ]
            for index, photo in enumerate(ordered):
                if photo.position != index:
                    photo.position = index
                    photo.save(update_fields=['position'])
        serializer = RestaurantPhotoSerializer(
            restaurant.photo_files.all(),
            many=True,
            context={'request': request},
        )
        return Response(serializer.data)


# Private dish photo: POST uploads/replaces the photo of one menu
# item, DELETE removes it. Owner only. Stored as WebP max 800 px,
# enough for the 92 px menu card and light for mobile clients.
class MyMenuItemPhotoView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_item(self, request, pk):
        return get_object_or_404(
            MenuItem, pk=pk, restaurant__owner=request.user
        )

    def post(self, request, pk):
        item = self.get_item(request, pk)
        uploaded = request.FILES.get('image')
        if not uploaded:
            return Response(
                {'error': 'Falta el archivo de imagen.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            image = Image.open(uploaded).convert('RGB')
        except Exception:
            return Response(
                {'error': 'El archivo no es una imagen válida.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        image.thumbnail((800, 800))
        buffer = BytesIO()
        image.save(buffer, format='WEBP', quality=78, method=6)
        old_name = item.image.name if item.image else None
        item.image.save(
            f'dish-{item.id}.webp',
            ContentFile(buffer.getvalue()),
            save=True,
        )
        if old_name and old_name != item.image.name:
            item.image.storage.delete(old_name)
        serializer = MenuItemSerializer(item, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        item = self.get_item(request, pk)
        if item.image:
            item.image.delete(save=False)
            item.image = None
            item.save(update_fields=['image'])
        return Response(status=status.HTTP_204_NO_CONTENT)


# Public order creation. The client calls this right before opening
# WhatsApp, so the same order exists in WhatsApp and in Pedidos.
# Prices and total always come from Django, never from the client.
class CreateRestaurantOrderView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk):
        restaurant = get_object_or_404(Restaurant, pk=pk)
        if not restaurant.is_open:
            return Response(
                {'error': 'Este negocio está cerrado y no recibe pedidos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_items = request.data.get('items')
        if not isinstance(raw_items, list) or not raw_items:
            return Response(
                {'error': 'El pedido debe incluir al menos un platillo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(raw_items) > 50:
            return Response(
                {'error': 'El pedido tiene demasiados platillos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        quantities = {}
        for entry in raw_items:
            try:
                menu_item_id = int(entry.get('menu_item_id'))
                quantity = int(entry.get('quantity'))
            except (AttributeError, TypeError, ValueError):
                return Response(
                    {'error': 'Un platillo del pedido no es válido.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if quantity < 1 or quantity > 99:
                return Response(
                    {'error': 'La cantidad de un platillo no es válida.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            quantities[menu_item_id] = quantities.get(menu_item_id, 0) + quantity
            if quantities[menu_item_id] > 99:
                return Response(
                    {'error': 'La cantidad de un platillo no es válida.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        menu_items = {
            item.id: item
            for item in MenuItem.objects.filter(
                restaurant=restaurant, id__in=quantities.keys()
            )
        }
        if len(menu_items) != len(quantities):
            return Response(
                {'error': 'Un platillo ya no pertenece a este negocio.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        unavailable = [
            item.name for item in menu_items.values()
            if item.is_sold_out or not item.is_available
        ]
        if unavailable:
            return Response(
                {'error': f'Ya no está disponible: {unavailable[0]}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        source = request.data.get('source')
        if source not in Order.Source.values:
            source = Order.Source.WEB
        customer_name = str(request.data.get('customer_name') or '').strip()[:120]
        if len(customer_name) < 2:
            return Response(
                {'error': 'Escribe tu nombre para enviar el pedido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        customer_whatsapp = ''.join(
            char for char in str(request.data.get('customer_whatsapp') or '')
            if char.isdigit()
        )
        if len(customer_whatsapp) == 12 and customer_whatsapp.startswith('52'):
            customer_whatsapp = customer_whatsapp[2:]
        if len(customer_whatsapp) != 10:
            return Response(
                {'error': 'Ingresa un número válido de 10 dígitos'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        customer_whatsapp = f'52{customer_whatsapp}'
        fulfillment = request.data.get('fulfillment')
        if fulfillment not in Order.Fulfillment.values:
            fulfillment = Order.Fulfillment.PICKUP
        delivery_address = str(
            request.data.get('delivery_address') or ''
        ).strip()[:250]
        if fulfillment == Order.Fulfillment.DELIVERY and len(delivery_address) < 5:
            return Response(
                {'error': 'Escribe la dirección de entrega.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        note = str(request.data.get('note') or '').strip()[:1000]
        total = sum(
            menu_items[item_id].price * quantity
            for item_id, quantity in quantities.items()
        )

        with transaction.atomic():
            order = Order.objects.create(
                restaurant=restaurant,
                customer_name=customer_name,
                customer_whatsapp=customer_whatsapp,
                fulfillment=fulfillment,
                delivery_address=delivery_address,
                note=note,
                source=source,
                total=total,
            )
            OrderItem.objects.bulk_create([
                OrderItem(
                    order=order,
                    menu_item=menu_items[item_id],
                    name=menu_items[item_id].name,
                    unit_price=menu_items[item_id].price,
                    quantity=quantity,
                )
                for item_id, quantity in quantities.items()
            ])
            # Keep Panel statistics working without double-counting:
            # clients no longer send order_intent separately.
            RestaurantEvent.objects.create(
                restaurant=restaurant,
                event_type=RestaurantEvent.Type.ORDER_INTENT,
            )
            RestaurantEvent.objects.bulk_create([
                RestaurantEvent(
                    restaurant=restaurant,
                    menu_item=menu_items[item_id],
                    event_type=RestaurantEvent.Type.DISH_QUANTITY,
                    quantity=quantity,
                )
                for item_id, quantity in quantities.items()
            ])
            transaction.on_commit(
                lambda order_id=order.id: send_new_order_notification(order_id)
            )

        order = Order.objects.prefetch_related('items').get(pk=order.pk)
        return Response(
            OrderSerializer(order).data,
            status=status.HTTP_201_CREATED,
        )


# Private order inbox: only the logged-in owner, only their restaurant.
class MyRestaurantOrdersView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            restaurant = Restaurant.objects.get(owner=request.user)
        except Restaurant.DoesNotExist:
            raise Http404('Aún no tienes un restaurante dado de alta.')
        orders = (
            Order.objects.filter(restaurant=restaurant)
            .prefetch_related('items')[:100]
        )
        return Response(OrderSerializer(orders, many=True).data)


# Private order status change with a small, explicit state machine.
class MyRestaurantOrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    ALLOWED_TRANSITIONS = {
        Order.Status.NEW: {Order.Status.PREPARING, Order.Status.CANCELLED},
        Order.Status.PREPARING: {Order.Status.READY, Order.Status.CANCELLED},
        Order.Status.READY: {Order.Status.DELIVERED, Order.Status.CANCELLED},
        Order.Status.DELIVERED: set(),
        Order.Status.CANCELLED: set(),
    }

    def patch(self, request, pk):
        order = get_object_or_404(
            Order.objects.prefetch_related('items'),
            pk=pk,
            restaurant__owner=request.user,
        )
        new_status = request.data.get('status')
        if new_status not in Order.Status.values:
            return Response(
                {'error': 'Estado de pedido no válido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if new_status == order.status:
            return Response(OrderSerializer(order).data)
        if new_status not in self.ALLOWED_TRANSITIONS[order.status]:
            return Response(
                {'error': 'Ese cambio de estado no está permitido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = new_status
        order.save(update_fields=['status', 'updated_at'])
        return Response(OrderSerializer(order).data)

# Private FCM token registration for the owner's Android phones.
# POST registers/reactivates this phone; DELETE deactivates it on logout.
class MyDeviceTokenView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @staticmethod
    def _clean_token(request):
        token = str(request.data.get('token') or '').strip()
        if len(token) < 20 or len(token) > 255 or any(
            char.isspace() for char in token
        ):
            return None
        return token

    def post(self, request):
        token = self._clean_token(request)
        platform = request.data.get('platform', OwnerDeviceToken.Platform.ANDROID)

        if token is None:
            return Response(
                {'error': 'Token de dispositivo no válido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if platform not in OwnerDeviceToken.Platform.values:
            return Response(
                {'error': 'Plataforma no válida.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # If this phone later signs in with another owner, move the token
        # to that owner instead of sending the previous owner's orders here.
        device, created = OwnerDeviceToken.objects.update_or_create(
            token=token,
            defaults={
                'user': request.user,
                'platform': platform,
                'is_active': True,
            },
        )
        return Response(
            {
                'registered': True,
                'platform': device.platform,
                'is_active': device.is_active,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def delete(self, request):
        token = self._clean_token(request)
        if token is None:
            return Response(
                {'error': 'Token de dispositivo no válido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        OwnerDeviceToken.objects.filter(
            user=request.user,
            token=token,
        ).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)