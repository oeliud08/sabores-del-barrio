import logging
import threading
from pathlib import Path

from django.conf import settings

from .models import Order, OwnerDeviceToken

logger = logging.getLogger(__name__)
_firebase_app = None
_firebase_lock = threading.Lock()


def _get_firebase_app():
    """Return the initialized Firebase app, or None when not configured."""
    global _firebase_app
    if _firebase_app is not None:
        return _firebase_app

    credentials_path = getattr(settings, 'FIREBASE_CREDENTIALS_PATH', '')
    if not credentials_path:
        logger.warning('FIREBASE_CREDENTIALS_PATH is not configured; push skipped.')
        return None
    if not Path(credentials_path).is_file():
        logger.warning('Firebase credentials file does not exist; push skipped.')
        return None

    with _firebase_lock:
        if _firebase_app is not None:
            return _firebase_app

        import firebase_admin
        from firebase_admin import credentials

        try:
            _firebase_app = firebase_admin.get_app()
        except ValueError:
            options = {}
            project_id = getattr(settings, 'FIREBASE_PROJECT_ID', '')
            if project_id:
                options['projectId'] = project_id
            _firebase_app = firebase_admin.initialize_app(
                credentials.Certificate(credentials_path),
                options or None,
            )
    return _firebase_app


def send_new_order_notification(order_id):
    """Send a data-only, high-priority push to every active owner phone.

    A push failure must never fail the customer's order, so every error is
    logged and converted to a zero/partial success count.
    """
    try:
        order = (
            Order.objects.select_related('restaurant', 'restaurant__owner')
            .get(pk=order_id)
        )
        device_tokens = list(
            OwnerDeviceToken.objects.filter(
                user=order.restaurant.owner,
                is_active=True,
            )
        )
        if not device_tokens:
            return 0

        app = _get_firebase_app()
        if app is None:
            return 0

        from firebase_admin import messaging

        fulfillment = (
            'Entrega a domicilio'
            if order.fulfillment == Order.Fulfillment.DELIVERY
            else 'Recoger en tienda'
        )
        message = messaging.MulticastMessage(
            tokens=[device.token for device in device_tokens],
            data={
                'type': 'new_order',
                'order_id': str(order.id),
                'customer_name': order.customer_name,
                'total': f'${order.total:.2f}',
                'fulfillment': fulfillment,
            },
            android=messaging.AndroidConfig(
                priority='high',
                ttl=3600,
            ),
        )
        response = messaging.send_each_for_multicast(message, app=app)

        invalid_ids = []
        for device, result in zip(device_tokens, response.responses):
            if isinstance(
                result.exception,
                (messaging.UnregisteredError, messaging.SenderIdMismatchError),
            ):
                invalid_ids.append(device.id)
        if invalid_ids:
            OwnerDeviceToken.objects.filter(id__in=invalid_ids).update(
                is_active=False,
            )

        logger.info(
            'New order push sent for order %s: %s success, %s failure.',
            order.id,
            response.success_count,
            response.failure_count,
        )
        return response.success_count
    except Exception:
        logger.exception('Could not send new order push for order %s.', order_id)
        return 0
