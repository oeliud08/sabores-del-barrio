// Login form for restaurant owners, by business email.
// Calls login() from services/api.js; the token is saved there.
import { useState } from 'react';
import { login } from '../services/api';
import './AuthForm.css';

export default function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="login-email">Correo del negocio</label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tunegocio@correo.mx"
          required
          autoComplete="email"
        />
      </div>
      <div className="field">
        <label htmlFor="login-pass">Contraseña</label>
        <div className="input-wrap">
          <input
            id="login-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Tu contraseña"
            required
            autoComplete="current-password"
          />
        </div>
      </div>
      {error && <p className="form-error show">{error}</p>}
      <button type="submit" className="btn btn-accent" disabled={loading}>
        {loading ? ' Entrando...' : ' Entrar a mi panel'}
      </button>
    </form>
  );
}