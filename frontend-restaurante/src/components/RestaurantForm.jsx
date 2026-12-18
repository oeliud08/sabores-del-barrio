// RestaurantForm: create or edit the owner's restaurant.
// - Address is NOT typed by hand. Tap "Obtener dirección", the browser
//   gives the real location, and Nominatim fills address, zone and coords.
// - Days are a Mon-Sun panel. Delivery is one select, payments are pills.
// - Cover photos: up to 3, uploaded from the device (see services/photos.js).
//   The API has no photo field yet, so they are saved in the browser only.
// All sections are always rendered, one after another, so the panel is
// one continuous page: Mi negocio, then Horario, then Envío y pago.
// The dashboard tabs only scroll to each section, they do not swap it.
// Props: restaurant (null when creating), onSaved (reload the dashboard).
import { useState, useEffect } from "react";
import {
  createMyRestaurant,
  updateMyRestaurant,
  uploadMyPhoto,
  deleteMyPhoto,
} from "../services/api";
import { getCurrentLocation, reverseGeocode } from "../services/location";
import {
  MAX_PHOTOS,
} from "../services/photos";
import "./AuthForm.css";

const EMPTY = {
  name: "",
  description: "",
  category: "Antojitos",
  address: "",
  whatsapp: "",
  email: "",
  opens_at: "18:30",
  closes_at: "23:00",
  days: "Vie, Sáb, Dom",
  delivery_info: "Gratis en la colonia",
  payment_methods: "Efectivo, Transferencia",
  latitude: null,
  longitude: null,
  location_label: "",
  is_open: true,
};

// Days of the week, in order. key is what is saved, label is what is shown.
const WEEK = [
  { key: "Lun", label: "Lunes" },
  { key: "Mar", label: "Martes" },
  { key: "Mié", label: "Miércoles" },
  { key: "Jue", label: "Jueves" },
  { key: "Vie", label: "Viernes" },
  { key: "Sáb", label: "Sábado" },
  { key: "Dom", label: "Domingo" },
];

const CATEGORIES = [
  "Antojitos",
  "Tacos",
  "Alitas",
  "Pozole",
  "Cemitas",
  "Hamburguesas",
  "Fondita",
  "Postres",
  "Otro",
];

const DELIVERY_SELECT = [
  "Gratis en la colonia",
  "Entrega a domicilio",
  "Recoger en tienda",
];

const PAYMENT_OPTIONS = ["Efectivo", "Tarjeta", "Transferencia"];

// "18:30" -> "6:30 PM"
function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

// "Vie, Sáb, Dom" -> "Vie – Dom"; non-consecutive days stay as a list.
function formatDays(text) {
  const keys = WEEK.filter((d) => (text || "").includes(d.key)).map(
    (d) => d.key,
  );
  if (keys.length === 0) return "";
  const idx = keys.map((k) => WEEK.findIndex((d) => d.key === k));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (consecutive && keys.length > 1)
    return `${keys[0]} – ${keys[keys.length - 1]}`;
  return keys.join(", ");
}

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

// Map an old delivery value to the single select value.
function parseDelivery(text) {
  if (!text) return DELIVERY_SELECT[0];
  if (text.includes("Gratis")) return "Gratis en la colonia";
  if (text.includes("Recoger")) return "Recoger en tienda";
  if (text.includes("Entrega")) return "Entrega a domicilio";
  return DELIVERY_SELECT[0];
}

export default function RestaurantForm({
  restaurant,
  onSaved,
  section = "all",
}) {
  const isCreate = !restaurant;
  // When the store is open ("conectada"), Mi negocio, Horario and
  // Envío y pago are blurred and cannot be edited. Close it to edit.
  const locked = Boolean(restaurant && restaurant.is_open);
  // Location is locked while the store is open, editable only when closed.
  const locationLocked = Boolean(restaurant && restaurant.is_open);
  const [form, setForm] = useState(
    restaurant ? { ...EMPTY, ...restaurant } : EMPTY,
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  // Locked by default once the store exists; the pencil unlocks editing.
  // When creating the store for the first time, they start unlocked.
  const [editingName, setEditingName] = useState(isCreate);
  const [editingPhone, setEditingPhone] = useState(isCreate);
  const [editingEmail, setEditingEmail] = useState(isCreate);
  const [photos, setPhotos] = useState(() =>
    restaurant && restaurant.photo_files && restaurant.photo_files.length > 0
      ? restaurant.photo_files
      : ((restaurant && restaurant.photos) || []).map((image) => ({
          id: null,
          image,
        })),
  );
  const [pendingFiles, setPendingFiles] = useState([]);
  const [cover, setCover] = useState(0);

  const [selectedDays, setSelectedDays] = useState(() =>
    parseDays(restaurant ? restaurant.days : EMPTY.days),
  );
  const [selectedPayments, setSelectedPayments] = useState(() =>
    parseOptions(
      restaurant ? restaurant.payment_methods : EMPTY.payment_methods,
      PAYMENT_OPTIONS,
    ),
  );

  // When the store arrives, load its saved photos by the store's real id.
  // Without this, the form keeps the samples loaded with id null ('new'),
  // and saving the form would overwrite the real photos with samples.
  useEffect(() => {
    if (!restaurant) return;
    setForm({ ...EMPTY, ...restaurant });
    setSelectedDays(parseDays(restaurant.days));
    setSelectedPayments(
      parseOptions(restaurant.payment_methods, PAYMENT_OPTIONS),
    );
    // Photos come from the API. One-time migration: if the API has none
    // yet but this browser has real uploads saved, adopt them so the
    // next save pushes them to the backend.

    const files = restaurant.photo_files || [];

    setPhotos(
      files.length > 0
        ? files
        : (restaurant.photos || []).map((image) => ({ id: null, image })),
    );
  }, [restaurant?.id]);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // Toggle one day: mark it open, or unmark it closed.
  function toggleDay(key) {
    setSelectedDays((prev) => {
      const next = prev.includes(key)
        ? prev.filter((d) => d !== key)
        : [...prev, key];
      const ordered = WEEK.filter((d) => next.includes(d.key)).map(
        (d) => d.key,
      );
      setForm((f) => ({ ...f, days: ordered.join(", ") }));
      return ordered;
    });
  }

  // Toggle one payment method.
  function togglePayment(value) {
    setSelectedPayments((prev) => {
      const next = prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value];
      const ordered = PAYMENT_OPTIONS.filter((opt) => next.includes(opt));
      setForm((f) => ({ ...f, payment_methods: ordered.join(", ") }));
      return ordered;
    });
  }

  async function handleUploadPhotos(e) {
    const files = Array.from(e.target.files || []).filter((f) =>
      f.type.startsWith("image/"),
    );
    e.target.value = "";
    if (files.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError("Máximo 3 fotos por restaurante.");
      return;
    }
    const chosen = files.slice(0, room);
    if (isCreate) {
      // No restaurant yet: keep the files and upload them right
      // after creating it. Preview uses a temporary object URL.
      setPendingFiles((prev) => [...prev, ...chosen]);
      setPhotos((prev) => [
        ...prev,
        ...chosen.map((file) => ({
          id: null,
          image: URL.createObjectURL(file),
        })),
      ]);
      return;
    }
    try {
      for (const file of chosen) {
        const saved = await uploadMyPhoto(file);
        setPhotos((prev) => [...prev, saved]);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemovePhoto(index) {
    const photo = photos[index];
    try {
      if (photo.id) await deleteMyPhoto(photo.id);
    } catch (err) {
      setError(err.message);
      return;
    }
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setCover((c) => (index <= c ? Math.max(0, c - 1) : c));
  }

  // Button: get the real location and fill the address from it.
  async function handleGetAddress() {
    setError("");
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
    setError("");
    if (!form.latitude || !form.longitude) {
      setError(
        'Primero pulsa "Obtener dirección" para fijar la ubicación real de tu tienda.',
      );
      return;
    }
    if (selectedDays.length === 0) {
      setError("Marca al menos un día que abras.");
      return;
    }
    if (selectedPayments.length === 0) {
      setError("Marca al menos un método de pago.");
      return;
    }
    setLoading(true);
    try {
      // Photos are real files now: they never travel in this JSON.
      const { photos: _ignored, photo_files: _ignoredFiles, ...data } = form;
      if (isCreate) {
        await createMyRestaurant(data);
        for (const file of pendingFiles) {
          await uploadMyPhoto(file);
        }
        setPendingFiles([]);
      } else {
        await updateMyRestaurant(data);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={locked ? "locked-form" : ""}>
      {locked && (
        <p className="locked-banner">
          <i className="bi bi-lock-fill"></i> No se podrá editar cuando se está
          conectado. Cierra la tienda para editar.
        </p>
      )}
      {
        <section className="card" id="negocio">
          <h2>
            <i className="bi bi-shop"></i> Mi negocio
          </h2>
          <p className="sub">Así te encuentran en el catálogo.</p>
          <div className="field-row">
            <div className="field">
              <label>Nombre del negocio</label>
              <div className="field-locked">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  readOnly={!editingName}
                  required
                />
                {!isCreate && (
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => setEditingName(!editingName)}
                    aria-label="Editar nombre del negocio"
                  >
                    <i
                      className={
                        editingName ? "bi bi-check-lg" : "bi bi-pencil"
                      }
                    ></i>
                  </button>
                )}
              </div>
            </div>
            <div className="field">
              <label>Categoría</label>
              <select
                value={
                  CATEGORIES.includes(form.category) ? form.category : "Otro"
                }
                onChange={(e) => set("category", e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>WhatsApp del negocio</label>
              <div className="field-locked">
                <input
                  type="text"
                  value={form.whatsapp}
                  onChange={(e) => set("whatsapp", e.target.value)}
                  placeholder="Ej. 222 123 4567"
                  readOnly={!editingPhone}
                  required
                />
                {!isCreate && (
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => setEditingPhone(!editingPhone)}
                    aria-label="Editar WhatsApp del negocio"
                  >
                    <i
                      className={
                        editingPhone ? "bi bi-check-lg" : "bi bi-pencil"
                      }
                    ></i>
                  </button>
                )}
              </div>
              <p className="hint">
                A este número llegan los pedidos del catálogo. Déjalo correcto:
                sin número, el cliente tiene que buscarte a mano.
              </p>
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
                <i className="bi bi-geo-alt-fill"></i>{" "}
                {locating ? "Obteniendo tu ubicación..." : "Obtener dirección"}
              </button>
              {form.location_label && (
                <p>Zona detectada: {form.location_label}</p>
              )}
              {form.latitude && form.longitude && (
                <p>
                  Ubicación fijada: {form.latitude}, {form.longitude}
                </p>
              )}
              {locationLocked && (
                <p>
                  La ubicación está fijada. Solo se puede cambiar cuando la
                  tienda está cerrada.
                </p>
              )}
            </div>
          </div>
          <div className="field">
            <label>Descripción corta</label>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows="3"
            />
          </div>
          <div className="field">
            <label>Correo</label>
            <div className="field-locked">
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                readOnly={!editingEmail}
              />
              {!isCreate && (
                <button
                  type="button"
                  className="edit-btn"
                  onClick={() => setEditingEmail(!editingEmail)}
                  aria-label="Editar correo"
                >
                  <i
                    className={editingEmail ? "bi bi-check-lg" : "bi bi-pencil"}
                  ></i>
                </button>
              )}
            </div>
          </div>
          <div className="field">
            <label>Foto de portada</label>
            <div className="cover-row">
              {photos.map((photo, i) => (
                <div
                  key={photo.id || `${(photo.image || "").slice(0, 32)}-${i}`}
                  className={cover === i ? "cover-thumb on" : "cover-thumb"}
                >
                  <img
                    src={photo.image}
                    alt={`Foto ${i + 1}`}
                    onClick={() => setCover(i)}
                  />
                  {cover === i && <span className="cover-badge">Portada</span>}
                  <button
                    type="button"
                    className="cover-remove"
                    onClick={() => handleRemovePhoto(i)}
                    aria-label={`Quitar foto ${i + 1}`}
                  >
                    <i className="bi bi-x"></i>
                  </button>
                </div>
              ))}
              {
                <label className="cover-upload">
                  <i className="bi bi-cloud-upload"></i>
                  <span>Subir foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadPhotos}
                    hidden
                  />
                </label>
              }
            </div>
            <div className="photo-tip">
              <p>
                <i className="bi bi-camera"></i>{" "}
                <strong>Para que tus fotos se vean bien:</strong> sube hasta 3,
                horizontales, de al menos 1200 × 750 px en JPG. Pon el platillo
                al centro, con luz natural y sin texto en la foto; deja libre la
                parte de arriba, ahí va el letrero de abierto. La primera es tu
                portada: elige tu platillo más antojable. Toca una foto para
                ponerla de portada.
              </p>
            </div>
          </div>
        </section>
      }

      {
        <section className="card" id="horario">
          <h2>
            <i className="bi bi-clock"></i> Horario
          </h2>
          <p className="sub">Los días y horas en que normalmente abres.</p>
          <div className="field">
            <label>Días que abres</label>
            <div className="days-panel">
              {WEEK.map((d) => {
                const isOpen = selectedDays.includes(d.key);
                return (
                  <button
                    key={d.key}
                    type="button"
                    className={isOpen ? "day-btn on" : "day-btn"}
                    onClick={() => toggleDay(d.key)}
                    aria-pressed={isOpen}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            {selectedDays.length === 0 && (
              <p>Marca al menos un día que abras.</p>
            )}
          </div>
          <div className="field-row">
            <div className="field">
              <label>Abres a las</label>
              <input
                type="time"
                value={form.opens_at}
                onChange={(e) => set("opens_at", e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Cierras a las</label>
              <input
                type="time"
                value={form.closes_at}
                onChange={(e) => set("closes_at", e.target.value)}
                required
              />
            </div>
          </div>
          <p className="summary-bar">
            <i className="bi bi-clock"></i> {formatDays(form.days)} ·{" "}
            {formatTime(form.opens_at)} a {formatTime(form.closes_at)}
          </p>
          <div className="field">
            <label>
              <input
                type="checkbox"
                checked={form.is_open}
                onChange={(e) => set("is_open", e.target.checked)}
              />{" "}
              Tienda abierta
            </label>
            {!form.is_open && (
              <p>Si la cierras, se desconecta y podrás cambiar su ubicación.</p>
            )}
          </div>
        </section>
      }

      {
        <section className="card" id="envio">
          <h2>
            <i className="bi bi-bicycle"></i> Envío y pago
          </h2>
          <p className="sub">Lo que el cliente ve antes de pedirte.</p>
          <div className="field">
            <label>Envío a domicilio</label>
            <select
              value={parseDelivery(form.delivery_info)}
              onChange={(e) => set("delivery_info", e.target.value)}
            >
              {DELIVERY_SELECT.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Formas de pago que aceptas</label>
            <div className="days-panel">
              {PAYMENT_OPTIONS.map((opt) => {
                const isOn = selectedPayments.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    className={isOn ? "pay-btn on" : "pay-btn"}
                    onClick={() => togglePayment(opt)}
                    aria-pressed={isOn}
                  >
                    <i
                      className={
                        isOn ? "bi bi-check-circle-fill" : "bi bi-circle"
                      }
                    ></i>{" "}
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedPayments.length === 0 && (
              <p>Marca al menos un método de pago.</p>
            )}
          </div>
        </section>
      }

      {error && <p className="form-error show">{error}</p>}
      <button
        type="submit"
        className={locked ? "btn btn-danger" : "btn btn-accent"}
        disabled={loading || locked}
      >
        {locked
          ? "Desconéctate para editar tu tienda"
          : loading
            ? "Guardando..."
            : isCreate
              ? "Crear mi tienda"
              : "Guardar cambios"}
      </button>
    </form>
  );
}
