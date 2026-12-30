import { useState } from "react";
import {
  confirmPasswordReset,
  requestPasswordReset,
} from "../services/api";
import "./AuthForm.css";

export function PasswordResetRequestForm({ initialEmail = "", onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const data = await requestPasswordReset(email);
      setNotice(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="reset-email">Correo del negocio</label>
        <input
          id="reset-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tunegocio@correo.mx"
          required
          autoComplete="email"
        />
        <p className="hint">
          Te enviaremos un enlace válido por 1 hora para crear una nueva
          contraseña.
        </p>
      </div>
      {error && <p className="form-error show">{error}</p>}
      {notice && <p className="form-success show">{notice}</p>}
      <button type="submit" className="btn btn-accent" disabled={loading}>
        {loading ? "Enviando…" : "Enviar enlace de recuperación"}
      </button>
      <button type="button" className="btn-link" onClick={onBack}>
        Volver a iniciar sesión
      </button>
    </form>
  );
}

export function PasswordResetConfirmForm({ token, onDone }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    try {
      const data = await confirmPasswordReset(token, password);
      setNotice(data.message);
      window.setTimeout(onDone, 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="reset-password">Nueva contraseña</label>
        <input
          id="reset-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      <div className="field">
        <label htmlFor="reset-password-confirm">Repite la contraseña</label>
        <input
          id="reset-password-confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Repite tu nueva contraseña"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      {error && <p className="form-error show">{error}</p>}
      {notice && <p className="form-success show">{notice}</p>}
      <button type="submit" className="btn btn-accent" disabled={loading}>
        {loading ? "Guardando…" : "Guardar nueva contraseña"}
      </button>
    </form>
  );
}
