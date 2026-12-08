// Login page with the reference brand panel on the left.
// No demo account box: demo data is sample only and is not used.
import LoginForm from '../components/LoginForm';
import './Login.css';

export default function Login({ onSuccess, onGoRegister }) {
  return (
    <div className="login-wrap">
      <section className="login-brand">
        <div className="brand-row">
          <div className="brand-mark"><i className="bi bi-shop"></i></div>
          <div>
            <div className="brand-name">Sabores del Barrio</div>
            <div className="brand-sub">Panel de restaurantes · Col. San José y Privadas</div>
          </div>
        </div>
        <h1>Tu menú, actualizado por ti. Sin repetir mensajes todos los días.</h1>
        <p className="lead">Entra con la cuenta de tu negocio y deja tu menú listo una sola vez. La comunidad lo consulta en el catálogo cuando tiene hambre.</p>
      </section>
      <div className="login-side">
        <div className="login-card">
          <h2>Entrar a mi negocio</h2>
          <p className="sub">Usa el correo y la contraseña que te dimos al registrar tu restaurante.</p>
          <LoginForm onSuccess={onSuccess} />
          <div className="register-callout">
            <p><b>¿Tu restaurante aún no tiene cuenta?</b><br />Regístralo para aparecer en el catálogo de la colonia.</p>
            <button type="button" className="btn btn-outline-accent" onClick={onGoRegister}>
              <i className="bi bi-person-plus"></i> Crear cuenta · Registrar mi restaurante
            </button>
          </div>
          <p className="client-note"><b>¿Eres cliente?</b> No necesitas cuenta ni contraseña: en la página del catálogo ves los menús y pides por WhatsApp.</p>
        </div>
      </div>
    </div>
  );
}