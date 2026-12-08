// MenuEditor: add, edit, mark sold out / daily special, and delete dishes.
// Props: menu (array from getMyMenu), onChanged (reload the menu in Dashboard).
import { useState } from 'react';
import { createMenuItem, updateMenuItem, deleteMenuItem } from '../services/api';
import './AuthForm.css';

const EMPTY = { name: '', description: '', price: '', is_daily_special: false, is_available: true, is_sold_out: false };

export default function MenuEditor({ menu, onChanged }) {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      is_daily_special: item.is_daily_special,
      is_available: item.is_available,
      is_sold_out: item.is_sold_out,
    });
    setError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = { ...form, price: Number(form.price) };
      if (editingId) {
        await updateMenuItem(editingId, data);
      } else {
        await createMenuItem(data);
      }
      cancelEdit();
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleSoldOut(item) {
    try {
      await updateMenuItem(item.id, { ...item, is_sold_out: !item.is_sold_out });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`¿Borrar "${item.name}" del menú?`)) return;
    try {
      await deleteMenuItem(item.id);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Nombre del platillo</label>
          <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} required />
        </div>
        <div className="field">
          <label>Descripción</label>
          <input type="text" value={form.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="field">
          <label>Precio (MXN)</label>
          <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set('price', e.target.value)} required />
        </div>
        <div className="field">
          <label>
            <input type="checkbox" checked={form.is_daily_special} onChange={(e) => set('is_daily_special', e.target.checked)} />
            {' '}Especial del día
          </label>
        </div>
        <div className="field">
          <label>
            <input type="checkbox" checked={form.is_sold_out} onChange={(e) => set('is_sold_out', e.target.checked)} />
            {' '}Agotado
          </label>
        </div>
        {error && <p className="form-error show">{error}</p>}
        <button type="submit" className="btn btn-accent" disabled={loading}>
          {loading ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Agregar platillo'}
        </button>
        {editingId && (
          <button type="button" className="btn btn-ghost" onClick={cancelEdit}>
            Cancelar edición
          </button>
        )}
      </form>

      <ul className="menu-list">
        {menu.map((item) => (
          <li key={item.id} className="menu-item">
            <strong>{item.name}</strong> — ${item.price}
            {item.is_daily_special && ' · Especial del día'}
            {item.is_sold_out && ' · Agotado'}
            <div className="menu-item-actions">
              <button type="button" className="btn btn-ghost" onClick={() => startEdit(item)}>
                Editar
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => handleToggleSoldOut(item)}>
                {item.is_sold_out ? 'Disponible' : 'Agotado'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => handleDelete(item)}>
                Borrar
              </button>
            </div>
          </li>
        ))}
        {menu.length === 0 && <li>Aún no tienes platillos.</li>}
      </ul>
    </div>
  );
}