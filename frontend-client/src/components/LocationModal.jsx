// Location permission modal: shown when we do not have real-time access yet.
// The "Permitir ubicación" button is what triggers the browser's own prompt,
// so it must be a user click, not an automatic call on page load.
import './LocationModal.css';

export default function LocationModal({ open, onAllow }) {
  if (!open) return null;
  return (
    <div className="modal-overlay">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="location-icon"><i className="bi bi-geo-alt-fill"></i></div>
        <h2>Vecino, activa tu ubicación</h2>
        <p>
          Para mostrarte los restaurantes cerca de ti necesitamos saber dónde estás.
        </p>
        <p>
          Sin tu ubicación no podemos filtrar por distancia, y tu experiencia no
          será buena: verías negocios lejos de ti o cerrados.
        </p>
        <ol className="location-steps">
          <li>
            <strong>Toca el candado de la barra de direcciones</strong>
            <span>Está junto a la dirección de esta página, arriba en tu navegador.</span>
          </li>
          <li>
            <strong>Entra a “Configuración del sitio”</strong>
            <span>Ahí busca el permiso de Ubicación.</span>
          </li>
          <li>
            <strong>Elige “Permitir”</strong>
            <span>Y recarga la página. Así solo vemos los negocios abiertos a menos de 15 km de ti.</span>
          </li>
        </ol>
        <button type="button" className="btn-wa location-allow" onClick={onAllow}>
          <i className="bi bi-geo-alt"></i> Activar mi ubicación
        </button>
        <button type="button" className="btn-ghost location-later" onClick={() => window.location.reload()}>
          Ya la activé, recargar página
        </button>
      </div>
    </div>
  );
}
