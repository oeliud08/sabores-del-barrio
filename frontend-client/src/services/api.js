// Base URL of the Django API.
// In development, Django runs on port 8000.
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';


// Function: gets the list of all restaurants from the API.
// Used by the client catalog page.
// Returns a list of restaurants, each one with its menu_items.
export async function getRestaurants() {
  const response = await fetch(`${API_URL}/restaurants/`);
  if (!response.ok) {
    throw new Error('No se pudo cargar la lista de restaurantes');
  }
  return response.json();
}


// Function: gets one restaurant by id, with its full menu.
// Used when the client clicks a card to see the detail.
export async function getRestaurant(id) {
  const response = await fetch(`${API_URL}/restaurants/${id}/`);
  if (!response.ok) {
    throw new Error('No se pudo cargar el restaurante');
  }
  return response.json();
}

// Function: records an anonymous Panel event (detail view,
// WhatsApp click, armed order). Fire-and-forget: it never blocks
// the WhatsApp link or the thanks modal, and failures are ignored.
export function trackRestaurantEvent(restaurantId, type, items = []) {
  fetch(`${API_URL}/restaurants/${restaurantId}/events/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, items }),
    keepalive: true,
  }).catch(() => {});
}


// Creates the real order in Django right before WhatsApp opens.
// Returns the saved order so the WhatsApp message can carry its folio.
export async function createRestaurantOrder(restaurantId, items, guest) {
  const response = await fetch(`${API_URL}/restaurants/${restaurantId}/orders/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: 'web',
      items,
      customer_name: guest.name,
      customer_whatsapp: guest.whatsapp,
      fulfillment: guest.fulfillment,
      delivery_address: guest.address,
      note: guest.note,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo guardar el pedido');
  }
  return data;
}
