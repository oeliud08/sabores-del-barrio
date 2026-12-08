// Real-time location service for the client catalog.
// Uses the browser Geolocation API + OpenStreetMap Nominatim (free, no key)
// to turn coordinates into a neighbourhood / zone name.
// The zone name is what later lets us delimit delivery zones.
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';

// Turn coordinates into a readable zone name, e.g. "San José, Puebla".
export async function reverseGeocode(lat, lon) {
  try {
    const url = `${NOMINATIM_URL}?format=json&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    const a = data.address || {};
    const zone = a.suburb || a.neighbourhood || a.residential || a.city_district || a.town || a.city;
    const city = a.city || a.town || a.state;
    if (zone && city && zone !== city) return `${zone}, ${city}`;
    return zone || city || 'Tu zona';
  } catch {
    return 'Tu zona';
  }
}

// 'granted' | 'prompt' | 'denied' | 'unsupported'
export async function getPermissionState() {
  if (!('geolocation' in navigator)) return 'unsupported';
  if (!navigator.permissions?.query) return 'prompt';
  try {
    const result = await navigator.permissions.query({ name: 'geolocation' });
    return result.state;
  } catch {
    return 'prompt';
  }
}

// One-shot location request. Resolves with { lat, lon, label }.
export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        const label = await reverseGeocode(lat, lon);
        resolve({ lat, lon, label });
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

// Real-time tracking. Calls onUpdate({ lat, lon, label }) on every move.
// Returns the watch id, so the caller can stop it with stopWatching(id).
export function watchLocation(onUpdate) {
  return navigator.geolocation.watchPosition(
    async (pos) => {
      const { latitude: lat, longitude: lon } = pos.coords;
      const label = await reverseGeocode(lat, lon);
      onUpdate({ lat, lon, label });
    },
    () => {},
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

export function stopWatching(watchId) {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
}

// A restaurant is only shown to a client within this distance (km).
export const MAX_DISTANCE_KM = 15;

// Haversine distance in km between two coordinates.
export function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(a));
}