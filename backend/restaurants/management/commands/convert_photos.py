import base64
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image

from restaurants.models import Restaurant, RestaurantPhoto


class Command(BaseCommand):
    help = 'Convert legacy base64 photos in Restaurant.photos to files.'

    def handle(self, *args, **options):
        converted = 0
        for restaurant in Restaurant.objects.all():
            legacy = restaurant.photos or []
            if not legacy:
                continue
            if restaurant.photo_files.exists():
                self.stdout.write(
                    f'{restaurant.name}: already has files, skipped.'
                )
                continue
            for position, data_url in enumerate(legacy[:3]):
                try:
                    header, encoded = data_url.split(',', 1)
                    raw = base64.b64decode(encoded)
                    image = Image.open(BytesIO(raw)).convert('RGB')
                except Exception:
                    self.stdout.write(
                        f'{restaurant.name}: photo {position} unreadable, skipped.'
                    )
                    continue
                image.thumbnail((1200, 1200))
                buffer = BytesIO()
                image.save(buffer, format='JPEG', quality=80, optimize=True)
                photo = RestaurantPhoto(
                    restaurant=restaurant, position=position
                )
                photo.image.save(
                    f'restaurant-{restaurant.id}-{position}.jpg',
                    ContentFile(buffer.getvalue()),
                    save=True,
                )
                converted += 1
            # Legacy JSON is emptied only after files exist.
            restaurant.photos = []
            restaurant.save(update_fields=['photos'])
            self.stdout.write(f'{restaurant.name}: converted.')
        self.stdout.write(f'Done. {converted} photos converted.')