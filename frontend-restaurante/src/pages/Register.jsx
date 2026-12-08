// Register page: centred card with the registration form.
import RegisterForm from '../components/RegisterForm';

export default function Register({ onSuccess, onGoLogin }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Registrar mi restaurante</h1>
        <p>Crea tu cuenta. Tu restaurante se publica solo, sin aprobación.</p>
        <RegisterForm onSuccess={onSuccess} />
        <p className="auth-switch">
          ¿Ya tienes cuenta?{' '}
          <button type="button" onClick={onGoLogin}>
            Entrar
          </button>
        </p>
      </div>
    </div>
  );
}