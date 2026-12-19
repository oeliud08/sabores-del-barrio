from io import BytesIO
from pathlib import Path

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageOps

from restaurants.models import RestaurantPhoto


class Command(BaseCommand):
    help = (
        'Convert existing restaurant photos to WebP '
        '(max 1000x1000, quality 78). Safe to run more than once.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Report what would be converted without changing files or DB.',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        converted = 0
        skipped = 0
        missing = 0
        errors = 0
        bytes_before = 0
        bytes_after = 0

        photos = RestaurantPhoto.objects.all().order_by('id')
        for photo in photos.iterator():
            old_name = photo.image.name if photo.image else ''
            if not old_name:
                skipped += 1
                self.stdout.write(f'SKIP photo {photo.id}: no image file')
                continue

            if Path(old_name).suffix.lower() == '.webp':
                skipped += 1
                self.stdout.write(f'SKIP photo {photo.id}: already WebP ({old_name})')
                continue

            storage = photo.image.storage
            if not storage.exists(old_name):
                missing += 1
                self.stdout.write(
                    self.style.WARNING(
                        f'MISSING photo {photo.id}: {old_name} not found in storage'
                    )
                )
                continue

            try:
                old_size = storage.size(old_name)
                with storage.open(old_name, 'rb') as source:
                    with Image.open(source) as opened:
                        image = ImageOps.exif_transpose(opened).convert('RGB')
                # Same limits as new uploads: card/detail photos do not
                # need more than 1000 px, and WebP quality 78 stays light.
                image.thumbnail((1000, 1000))
                buffer = BytesIO()
                image.save(buffer, format='WEBP', quality=78, method=6)
                new_content = buffer.getvalue()
            except Exception as exc:
                errors += 1
                self.stdout.write(
                    self.style.ERROR(
                        f'ERROR photo {photo.id} ({old_name}): {exc}'
                    )
                )
                continue

            if dry_run:
                converted += 1
                bytes_before += old_size
                bytes_after += len(new_content)
                self.stdout.write(
                    f'DRY-RUN photo {photo.id}: {old_name} '
                    f'({old_size} bytes) -> WebP ({len(new_content)} bytes)'
                )
                continue

            new_filename = f'{Path(old_name).stem}.webp'
            try:
                # Save the new file first, then point the DB row at it.
                # The old file is deleted only after both steps succeed.
                photo.image.save(
                    new_filename,
                    ContentFile(new_content),
                    save=False,
                )
                new_name = photo.image.name
                try:
                    photo.save(update_fields=['image'])
                except Exception:
                    # Do not leave the new file orphaned if the DB update
                    # fails; the row still points at the old file.
                    if new_name != old_name and storage.exists(new_name):
                        storage.delete(new_name)
                    photo.image.name = old_name
                    raise
            except Exception as exc:
                errors += 1
                self.stdout.write(
                    self.style.ERROR(
                        f'ERROR photo {photo.id} ({old_name}): {exc}'
                    )
                )
                continue

            if new_name != old_name and storage.exists(old_name):
                try:
                    storage.delete(old_name)
                except Exception as exc:
                    # Conversion already succeeded; a leftover old file is
                    # harmless and can be removed manually.
                    self.stdout.write(
                        self.style.WARNING(
                            f'WARNING photo {photo.id}: converted to {new_name}, '
                            f'but old file {old_name} could not be deleted: {exc}'
                        )
                    )

            converted += 1
            bytes_before += old_size
            bytes_after += len(new_content)
            self.stdout.write(
                f'CONVERTED photo {photo.id}: {old_name} '
                f'({old_size} bytes) -> {new_name} ({len(new_content)} bytes)'
            )

        action = 'Would convert' if dry_run else 'Converted'
        self.stdout.write(
            self.style.SUCCESS(
                f'{action}: {converted}; skipped: {skipped}; '
                f'missing: {missing}; errors: {errors}; '
                f'bytes before: {bytes_before}; bytes after: {bytes_after}'
            )
        )
