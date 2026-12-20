// MenuEditor: one card per dish, like the reference design.
// Each card has its own photo thumbnail, name, price, optional description,
// an "Agotado hoy" switch that saves at once, and a "Quitar" button.
// A new-dish card at the end adds a platillo. Saving a card sends it to the API.
// Props: menu (array from getMyMenu), onChanged (reload the menu in Dashboard).
import { useEffect, useState } from 'react';
import { createMenuItem, updateMenuItem, deleteMenuItem, uploadMenuItemPhoto, deleteMenuItemPhoto } from '../services/api';
import './AuthForm.css';

const DESCRIPTION_MAX_LENGTH = 120;

const EMPTY = { name: '', description: '', price: '', is_daily_special: false, is_available: true, is_sold_out: false };



// Character counter for the dish description, with a warning near the limit.
function DescriptionCounter({ value }) {
  const length = (value || '').length;
  const nearLimit = length >= DESCRIPTION_MAX_LENGTH - 15;
  return (
    <small className={nearLimit ? 'char-counter is-near-limit' : 'char-counter'} aria-live="polite">
      {length}/{DESCRIPTION_MAX_LENGTH}
    </small>
  );
}

// One editable dish card.
function DishCard({ item, onChanged, onError }) {
  const [form, setForm] = useState({
    name: item.name,
    description: item.description || '',
    price: String(item.price),
    is_daily_special: item.is_daily_special,
    is_available: item.is_available,
    is_sold_out: item.is_sold_out,
  });
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [saved, setSaved] = useState('');

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved('');
  }

  async function save(data) {
    setSaving(true);
    try {
      const price = data && data.price !== undefined ? data.price : form.price;
      await updateMenuItem(item.id, { ...form, ...data, price: Number(price) });
      setSaved('Guardado');
      onChanged();
    } catch (err) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Sold-out switch: saves immediately, so the catalog shows it at once.
  async function handleToggleSoldOut() {
    const next = !form.is_sold_out;
    setForm((f) => ({ ...f, is_sold_out: next }));
    await save({ is_sold_out: next });
  }

  async function handlePhotoChange(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      await uploadMenuItemPhoto(item.id, file);
      onChanged();
    } catch (err) {
      onError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handlePhotoDelete() {
    setPhotoBusy(true);
    try {
      await deleteMenuItemPhoto(item.id);
      onChanged();
    } catch (err) {
      onError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`¿Quitar "${item.name}" del menú?`)) return;
    try {
      await deleteMenuItem(item.id);
      onChanged();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="dish-card">
      <div className="dish-photo-wrap">
        {item.image ? (
          <>
            <img className="dish-photo" src={item.image} alt={item.name} loading="lazy" decoding="async" />
            <label className="dish-photo-change">
              <i className="bi bi-cloud-upload" aria-hidden="true"></i>
              <span>{photoBusy ? 'Subiendo...' : 'Cambiar foto'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoChange} disabled={photoBusy} hidden />
            </label>
            <button type="button" className="dish-photo-remove" onClick={handlePhotoDelete} disabled={photoBusy}>
              Quitar foto
            </button>
          </>
        ) : (
          <label className="dish-upload-box">
            <i className="bi bi-cloud-upload" aria-hidden="true"></i>
            <span>{photoBusy ? 'Subiendo...' : 'Subir foto'}</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} disabled={photoBusy} hidden />
          </label>
        )}
      </div>
      <div className="dish-fields">
        <div className="field-row">
          <div className="field">
            <label>Platillo</label>
            <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="field price-field">
            <label>Precio</label>
            <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set('price', e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Descripción (opcional)</label>
          <input type="text" value={form.description} maxLength={DESCRIPTION_MAX_LENGTH} onChange={(e) => set('description', e.target.value)} />
          <DescriptionCounter value={form.description} />
        </div>
        <div className="dish-actions">
          <button
            type="button"
            className={form.is_sold_out ? 'switch on' : 'switch'}
            onClick={handleToggleSoldOut}
            aria-pressed={form.is_sold_out}
            aria-label="Agotado hoy"
          >
            <span />
          </button>
          <span>Agotado hoy</span>
          <button type="button" className="btn btn-ghost dish-save" onClick={() => save()} disabled={saving}>
            {saving ? 'Guardando...' : saved || 'Guardar'}
          </button>
          <button type="button" className="dish-delete" onClick={handleDelete}>
            <i className="bi bi-trash"></i> Quitar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MenuEditor({ menu, onChanged }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [newPhoto, setNewPhoto] = useState(null);
  const [newPhotoPreview, setNewPhotoPreview] = useState('');

  // Local preview for the optional photo of a dish that does not exist yet.
  useEffect(() => {
    if (!newPhoto) {
      setNewPhotoPreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(newPhoto);
    setNewPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [newPhoto]);

  function handleNewPhotoChange(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (file) setNewPhoto(file);
  }

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const created = await createMenuItem({ ...form, price: Number(form.price) });
      // The dish already exists at this point: a photo failure must not
      // look like the whole dish failed, and the owner can retry from
      // the "Subir foto" box on the new dish card.
      if (newPhoto) {
        try {
          await uploadMenuItemPhoto(created.id, newPhoto);
        } catch (photoErr) {
          setError(
            `El platillo se creó, pero la foto no se subió: ${photoErr.message} ` +
            'Puedes reintentarlo con "Subir foto" en su tarjeta.',
          );
        }
      }
      setForm(EMPTY);
      setNewPhoto(null);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="sub">Revisa que cada precio sea el tuyo de hoy: lo que pongas aquí es lo que el cliente ve en el catálogo.</p>
      <div className="dish-list">
        {menu.map((item) => (
          <DishCard key={item.id} item={item} onChanged={onChanged} onError={setError} />
        ))}
        {menu.length === 0 && <p>Aún no tienes platillos.</p>}
      </div>

      <form onSubmit={handleSubmit} className="dish-card dish-new">
        <div className="dish-photo-wrap">
          {newPhotoPreview ? (
            <>
              <img className="dish-photo" src={newPhotoPreview} alt="Vista previa del platillo nuevo" />
              <label className="dish-photo-change">
                <i className="bi bi-cloud-upload" aria-hidden="true"></i>
                <span>Cambiar foto</span>
                <input type="file" accept="image/*" onChange={handleNewPhotoChange} disabled={loading} hidden />
              </label>
              <button type="button" className="dish-photo-remove" onClick={() => setNewPhoto(null)} disabled={loading}>
                Quitar foto
              </button>
            </>
          ) : (
            <label className="dish-upload-box">
              <i className="bi bi-cloud-upload" aria-hidden="true"></i>
              <span>Subir foto</span>
              <input type="file" accept="image/*" onChange={handleNewPhotoChange} disabled={loading} hidden />
            </label>
          )}
        </div>
        <div className="dish-fields">
          <div className="field-row">
            <div className="field">
              <label>Platillo nuevo</label>
              <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} required />
            </div>
            <div className="field price-field">
              <label>Precio</label>
              <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set('price', e.target.value)} required />
            </div>
          </div>
          <div className="field">
            <label>Descripción (opcional)</label>
            <input type="text" value={form.description} maxLength={DESCRIPTION_MAX_LENGTH} onChange={(e) => set('description', e.target.value)} />
            <DescriptionCounter value={form.description} />
          </div>
          <div className="field">
            <label>
              <input type="checkbox" checked={form.is_daily_special} onChange={(e) => set('is_daily_special', e.target.checked)} />
              {' '}Especial del día
            </label>
          </div>
          {error && <p className="form-error show">{error}</p>}
          <button type="submit" className="btn btn-accent" disabled={loading}>
            {loading ? 'Guardando...' : 'Agregar platillo'}
          </button>
        </div>
      </form>
    </div>
  );
}
