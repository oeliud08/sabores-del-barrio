// Login page: dark two-column design from the reference screenshot.
// Left: food photo panel with brand, headline, checklist and WhatsApp note.
// Right: dark login card, email login, register opens as a modal.
// No demo account box: Doña Mary is sample data only, not a real restaurant,
// and those demo credentials do not exist.
import { useState } from 'react';
import LoginForm from '../components/LoginForm';
import RegisterForm from '../components/RegisterForm';
import { PasswordResetConfirmForm } from '../components/PasswordResetForms';
import './Login.css';

export default function Login({ onSuccess, notice, resetToken, onResetDone }) {
  // Modal state: true = register window is open.
  const [showRegister, setShowRegister] = useState(false);

  return (
    <div className="login-wrap">
      <section className="login-brand">
        <div className="brand-row">
          <div className="brand-mark"><i className="bi bi-shop"></i></div>
          <div>
            <div className="brand-name">Sabores del Barrio</div>
            <div className="brand-sub">Panel de restaurantes · En tu colonia</div>
          </div>
        </div>
        <div className="brand-bottom">
          <h1>Tu menú, actualizado por ti. Sin repetir mensajes todos los días.</h1>
          <p className="lead">Entra con la cuenta de tu negocio y deja tu menú listo una sola vez. La comunidad lo consulta en el catálogo cuando tiene hambre.</p>
          <ul className="brand-checks">
            <li><i className="bi bi-check-circle-fill"></i> Edita tus platillos y precios cuando cambien, en segundos.</li>
            <li><i className="bi bi-check-circle-fill"></i> Marca abierto o cerrado, y agotado cuando algo se termina.</li>
            <li><i className="bi bi-check-circle-fill"></i> Cambia tu horario, el envío y las formas de pago.</li>
          </ul>
          <p className="wa-note"><i className="bi bi-whatsapp"></i> Aquí no recibes pedidos. El cliente pide desde el catálogo y el pedido llega directo a tu WhatsApp, como siempre.</p>
        </div>
      </section>
      <div className="login-side">
        <div className="login-card">
          <h2>{resetToken ? 'Crear nueva contraseña' : 'Entrar a mi negocio'}</h2>
          <p className="sub">
            {resetToken
              ? 'Escribe una contraseña nueva para tu cuenta de restaurante.'
              : 'Usa el correo y la contraseña que te dimos al registrar tu restaurante.'}
          </p>
          {notice && <p className="form-success show">{notice}</p>}
          {resetToken ? (
            <PasswordResetConfirmForm token={resetToken} onDone={onResetDone} />
          ) : (
            <LoginForm onSuccess={onSuccess} />
          )}
          <div className="register-callout">
            <p><b>¿Tu restaurante aún no tiene cuenta?</b><br />Regístralo para aparecer en el catálogo de la colonia.</p>
            <button type="button" className="btn btn-outline-accent" onClick={() => setShowRegister(true)}>
              <i className="bi bi-person-plus"></i> Crear cuenta · Registrar mi restaurante
            </button>
          </div>
          <p className="client-note"><b>¿Eres cliente?</b> No necesitas cuenta ni contraseña: en la página del catálogo ves los menús y pides por WhatsApp.</p>
        </div>
      </div>

      {/* Register modal: floating window over the login page. */}
      {showRegister && (
        <div className="modal-overlay" onClick={() => setShowRegister(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowRegister(false)} aria-label="Cerrar">
              <i className="bi bi-x-lg"></i>
            </button>
            <h2>Registrar mi restaurante</h2>
            <p className="sub">Crea tu cuenta y tu restaurante se publica solo, sin aprobación.</p>
            <RegisterForm />
          </div>
        </div>
      )}
    </div>
  );
}
