// API client for the restaurant owner app.
// The token is stored in localStorage after login/register
// and sent as "Authorization: Token <token>" on private requests.
const API_URL = 'http://127.0.0.1:8000/api';
const TOKEN_KEY = 'sabores_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function isLoggedIn() {
  return Boolean(getToken());
}

function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Token ${token}` } : {}),
  };
}

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // DRF returns field errors or {"error": "..."}; surface the first message.
    const message = data.error || data.detail || JSON.stringify(data);
    throw new Error(message);
  }
  return data;
}

// Register a new owner account; saves the token on success.
export async function register(username, email, password) {
  const res = await fetch(`${API_URL}/accounts/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  });
  const data = await handleResponse(res);
  saveToken(data.token);
  return data;
}

// Log in an existing owner; saves the token on success.
// Log in an existing owner by email; saves the token on success.
export async function login(email, password) {
  const res = await fetch(`${API_URL}/accounts/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await handleResponse(res);
  saveToken(data.token);
  return data;
}

export function logout() {
  removeToken();
}

// My restaurant (private): GET returns it, PUT updates it.
// Returns 404 until the owner creates their restaurant in the Dashboard.
export async function getMyRestaurant() {
  const res = await fetch(`${API_URL}/restaurants/my/`, {
    headers: authHeaders(),
  });
  return handleResponse(res);
}

// Panel stats (private): real counts for the last 7 days.
export async function getMyStats() {
  const res = await fetch(`${API_URL}/restaurants/my/stats/`, {
    headers: authHeaders(),
  });
  return handleResponse(res);
}

// Open/close only: PATCH sends just is_open, never the location,
// so the toggle can never trip the location lock.
export async function setMyRestaurantOpen(isOpen) {
  const res = await fetch(`${API_URL}/restaurants/my/`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ is_open: isOpen }),
  });
  return handleResponse(res);
}

export async function updateMyRestaurant(data) {
  const res = await fetch(`${API_URL}/restaurants/my/`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

// Create my restaurant (private): POST creates the owner's first restaurant.
// Location is sent here once and fixed by the backend.
export async function createMyRestaurant(data) {
  const res = await fetch(`${API_URL}/restaurants/my/create/`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

// My menu (private): list and create items.
export async function getMyMenu() {
  const res = await fetch(`${API_URL}/restaurants/my/menu/`, {
    headers: authHeaders(),
  });
  return handleResponse(res);
}

export async function createMenuItem(data) {
  const res = await fetch(`${API_URL}/restaurants/my/menu/`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

// Update one menu item (private): PUT /api/restaurants/my/menu/<id>/
export async function updateMenuItem(id, data) {
  const res = await fetch(`${API_URL}/restaurants/my/menu/${id}/`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

// Delete one menu item (private): DELETE /api/restaurants/my/menu/<id>/
export async function deleteMenuItem(id) {
  const res = await fetch(`${API_URL}/restaurants/my/menu/${id}/`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) return handleResponse(res);
  return true;
}