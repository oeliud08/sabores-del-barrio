// RestaurantForm: create or edit the owner's restaurant.
// - Address is NOT typed by hand. Tap "Obtener dirección", the browser
//   gives the real location, and Nominatim fills address, zone and coords.
// - Days, delivery and payments are checkbox panels, not text fields.
//   They are saved as comma-joined text in the same backend fields.
// Props: restaurant (null when creating), onSaved (reload the dashboard).
import { useState } from 'react';
import { createMyRestaurant, updateMyRestaurant } from '../services/api';
import { getCurrentLocation, reverseGeocode } from '../services/location';
import './AuthForm.css';

const EMPTY = {
  name: '',
  description: '',
  category: 'Antojitos',
  address: '',
  whatsapp: '',
  email: '',
  opens_at: '18:30',
  closes_at: '23:00',
  days: 'Vie, Sáb, Dom',
  delivery_info: 'Entrega a domicilio',
  payment_methods: 'Efectivo, Transferencia',
  latitude: null,
  longitude: null,
  location_label: '',
  is_open: true,
};

// Days of the week, in order. key is what is saved, label is what is shown.
const WEEK = [
  { key: 'Lun', label: 'Lunes' },
  { key: 'Mar', label: 'Martes' },
  { key: 'Mié', label: 'Miércoles' },
  { key: 'Jue', label: 'Jueves' },
  { key: 'Vie', label: 'Viernes' },
  { key: 'Sáb', label: 'Sábado' },
  { key: 'Dom', label: 'Domingo' },
];

const DELIVERY_OPTIONS = [
  'Entrega a domicilio',
  'Recoger en tienda',
  'Envío gratis en colonia',
];

const PAYMENT_OPTIONS = [
  'Efectivo',
  'Tarjeta',
  'Transferencia',
];

// Read saved days text, e.g. "Lun, Mar, Vie", and return the selected keys.
function parseDays(text) {
  if (!text) return [];
  return WEEK.filter((d) => text.includes(d.key)).map((d) => d.key);
}

// Read saved text and return the selected options.
function parseOptions(text, options) {
  if (!text) return [];
  return options.filter((opt) => text.includes(opt));
}

export default function RestaurantForm({ restaurant, onSaved }) {
  const isCreate = !restaurant;
  // Location is locked while the store is open, editable only when closed.
  const locationLocked = Boolean(restaurant && restaurant.is_open);
  const [form, setForm] = useState(restaurant ? { ...EMPTY, ...restaurant } : EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  const [selectedDays, setSelectedDays] = useState(() =>
    parseDays(restaurant ? restaurant.days : EMPTY.days),
  );
  const [selectedDelivery, setSelectedDelivery] = useState(() =>
    parseOptions(restaurant ? restaurant.delivery_info : EMPTY.delivery_info, DELIVERY_OPTIONS),
  );
  const [selectedPayments, setSelectedPayments] = useState(() =>
    parseOptions(restaurant ? restaurant.payment_methods : EMPTY.payment_methods, PAYMENT_OPTIONS),
  );

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // Toggle one day: mark it open, or unmark it closed.
  function toggleDay(key) {
    setSelectedDays((prev) => {
      const next = prev.includes(key)
        ? prev.filter((d) => d !== key)
        : [...prev, key];
      const ordered = WEEK.filter((d) => next.includes(d.key)).map((d) => d.key);
      setForm((f) => ({ ...f, days: ordered.join(', ') }));
      return ordered;
    });
  }

  // Generic toggle for delivery / payments panels.
  function toggleOption(value, selected, setSelected, field) {
    const next = selected.includes(value)
      ? selected.filter((v) => v !== value)
      : [...selected, value];
    const options = field === 'delivery_info' ? DELIVERY_OPTIONS : PAYMENT_OPTIONS;
    const ordered = options.filter((opt) => next.includes(opt));
    setSelected(ordered);
    setForm((f) => ({ ...f, [field]: ordered.join(', ') }));
  }

  // Button: get the real location and fill the address from it.
  async function handleGetAddress() {
    setError('');
    setLocating(true);
    try {
      const coords = await getCurrentLocation();
      const place = await reverseGeocode(coords.latitude, coords.longitude);
      setForm((f) => ({
        ...f,
        address: place.address,
        latitude: Number(Number(place.latitude).toFixed(6)),
        longitude: Number(Number(place.longitude).toFixed(6)),
        location_label: place.label,
    }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLocating(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.latitude || !form.longitude) {
      setError('Primero pulsa "Obtener dirección" para fijar la ubicación real de tu tienda.');
      return;
    }
    if (selectedDays.length === 0) {
      setError('Marca al menos un día que abras.');
      return;
    }
    if (selectedDelivery.length === 0) {
      setError('Marca al menos una forma de entrega.');
      return;
    }
    if (selectedPayments.length === 0) {
      setError('Marca al menos un método de pago.');
      return;
    }
    setLoading(true);
    try {
      if (isCreate) {
        await createMyRestaurant(form);
      } else {
        await updateMyRestaurant(form);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label>Nombre de la tienda</label>
        <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} required />
      </div>

      <div className="field">
        <label>Descripción</label>
        <input type="text" value={form.description} onChange={(e) => set('description', e.target.value)} />
      </div>

      <div className="field">
        <label>Categoría</label>
        <input type="text" value={form.category} onChange={(e) => set('category', e.target.value)} required />
      </div>

      <div className="field">
        <label>Dirección</label>
        <input
          type="text"
          value={form.address}
          readOnly
          placeholder="Pulsa Obtener dirección para llenarla desde tu ubicación real"
        />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleGetAddress}
          disabled={locating || locationLocked}
        >
          <i className="bi bi-geo-alt-fill"></i>{' '}
          {locating ? 'Obteniendo tu ubicación...' : 'Obtener dirección'}
        </button>
        {form.location_label && <p>Zona detectada: {form.location_label}</p>}
        {form.latitude && form.longitude && (
          <p>Ubicación fijada: {form.latitude}, {form.longitude}</p>
        )}
        {locationLocked && (
          <p>La ubicación está fijada. Solo se puede cambiar cuando la tienda está cerrada.</p>
        )}
      </div>

      <div className="field">
        <label>WhatsApp</label>
        <input type="text" value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} required />
      </div>

      <div className="field">
        <label>Correo</label>
        <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
      </div>

      <div className="field">
        <label>Abre a las</label>
        <input type="time" value={form.opens_at} onChange={(e) => set('opens_at', e.target.value)} required />
      </div>

      <div className="field">
        <label>Cierra a las</label>
        <input type="time" value={form.closes_at} onChange={(e) => set('closes_at', e.target.value)} required />
      </div>

      <div className="field">
        <label>Días que abre</label>
        <div className="days-panel">
          {WEEK.map((d) => {
            const isOpen = selectedDays.includes(d.key);
            return (
              <button
                key={d.key}
                type="button"
                className={isOpen ? 'day-btn on' : 'day-btn'}
                onClick={() => toggleDay(d.key)}
                aria-pressed={isOpen}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        {selectedDays.length === 0 && <p>Marca al menos un día que abras.</p>}
      </div>

      <div className="field">
        <label>Envío</label>
        <div className="days-panel">
          {DELIVERY_OPTIONS.map((opt) => {
            const isOn = selectedDelivery.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                className={isOn ? 'day-btn on' : 'day-btn'}
                onClick={() => toggleOption(opt, selectedDelivery, setSelectedDelivery, 'delivery_info')}
                aria-pressed={isOn}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {selectedDelivery.length === 0 && <p>Marca al menos una forma de entrega.</p>}
      </div>

      <div className="field">
        <label>Pagos que aceptas</label>
        <div className="days-panel">
          {PAYMENT_OPTIONS.map((opt) => {
            const isOn = selectedPayments.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                className={isOn ? 'day-btn on' : 'day-btn'}
                onClick={() => toggleOption(opt, selectedPayments, setSelectedPayments, 'payment_methods')}
                aria-pressed={isOn}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {selectedPayments.length === 0 && <p>Marca al menos un método de pago.</p>}
      </div>

      <div className="field">
        <label>
          <input type="checkbox" checked={form.is_open} onChange={(e) => set('is_open', e.target.checked)} />
          {' '}Tienda abierta
        </label>
        {!form.is_open && <p>Si la cierras, se desconecta y podrás cambiar su ubicación.</p>}
      </div>

      {error && <p className="form-error show">{error}</p>}
      <button type="submit" className="btn btn-accent" disabled={loading}>
        {loading ? 'Guardando...' : isCreate ? 'Crear mi tienda' : 'Guardar cambios'}
      </button>
    </form>
  );
}