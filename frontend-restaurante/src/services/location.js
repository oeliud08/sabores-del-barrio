// Location service for the restaurant panel.
// Uses the browser geolocation (real location) and Nominatim
// to turn coordinates into a readable address and zone.

// Reverse geocode: coordinates -> { label, address, latitude, longitude }
// label is the zone, e.g. "Col. San José, Puebla".
// address is the full address, e.g. "Calle ..., Col. ..., Puebla, ...".
export async function reverseGeocode(lat, lon) {
  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2` +
    `&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('No se pudo obtener la dirección.');
  const data = await res.json();
  const a = data.address || {};
  const zone = a.suburb || a.neighbourhood || a.residential || a.city_district || a.town || a.city || '';
  const city = a.city || a.town || a.village || a.state || '';
  const label = zone && city ? `${zone}, ${city}` : zone || city || data.display_name || '';
  return {
    label,
    address: data.display_name || label,
    latitude: Number(Number(lat).toFixed(6)),
    longitude: Number(Number(lon).toFixed(6)),
  };
}

// One-shot real location from the browser.
export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Tu navegador no permite obtener la ubicación.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => reject(new Error('No diste permiso para usar tu ubicación. Actívala en el navegador e inténtalo de nuevo.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  });
}