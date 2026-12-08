// Cover photos for the restaurant panel.
// The API has no photo field yet, so uploaded photos are kept in the
// browser (localStorage) for now, up to 3 per restaurant. When the backend
// gets a photo field, this service is the place to switch to the API.
export const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=800&q=80',
];

export const MAX_PHOTOS = 3;

function key(restaurantId) {
  return `sabores_photos_${restaurantId || 'new'}`;
}

// Load the saved photos for a restaurant, or the samples if none saved.
export function loadPhotos(restaurantId) {
  try {
    const raw = localStorage.getItem(key(restaurantId));
    if (!raw) return [...SAMPLE_PHOTOS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SAMPLE_PHOTOS];
  } catch {
    return [...SAMPLE_PHOTOS];
  }
}

export function savePhotos(restaurantId, photos) {
  try {
    localStorage.setItem(key(restaurantId), JSON.stringify(photos.slice(0, MAX_PHOTOS)));
    return true;
  } catch {
    // Quota exceeded (a full-size photo data URL is several MB):
    // the caller must tell the user, not stay silent.
    return false;
  }
}

// Read image files (File objects) as data URLs, so they can be previewed
// and saved in localStorage without a backend upload yet.
// Read image files as data URLs, downscaled to max 800 px wide (JPEG,
// quality 0.8), so they fit in localStorage (~5 MB quota). A full-size
// phone photo as a data URL is several MB and setItem throws
// QuotaExceededError, so it looked saved in the session and vanished
// on reload.
export function readFilesAsDataUrls(files) {
  const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
  return Promise.all(
    list.map(
      (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              const scale = Math.min(1, 800 / img.width);
              const canvas = document.createElement('canvas');
              canvas.width = Math.round(img.width * scale);
              canvas.height = Math.round(img.height * scale);
              canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = () => resolve(null);
            img.src = reader.result;
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        }),
    ),
  ).then((urls) => urls.filter(Boolean));
}
