// Location permission modal: shown when we do not have real-time access yet.
// The "Permitir ubicación" button is what triggers the browser's own prompt,
// so it must be a user click, not an automatic call on page load.
import './LocationModal.css';

export default function LocationModal({ open, denied, onAllow, onClose }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="location-icon"><i className="bi bi-geo-alt-fill"></i></div>
        <h2>Para mejorar tu experiencia debemos acceder a tu ubicación en tiempo real.</h2>
        <p>
          Así podremos delimitar zonas y mostrarte solo los restaurantes de tu colonia,
          sin que tengas que buscarlos.
        </p>
        {denied && (
          <p className="location-denied">
            Parece que el acceso está bloqueado en este navegador.
            Actívalo en el candado de la barra de direcciones, Permisos del sitio, Ubicación,
            y vuelve a intentarlo.
          </p>
        )}
        <button type="button" className="btn-wa location-allow" onClick={onAllow}>
          <i className="bi bi-geo-alt"></i> Permitir ubicación
        </button>
        <button type="button" className="btn-ghost location-later" onClick={onClose}>
          Continuar sin ubicación
        </button>
      </div>
    </div>
  );
}