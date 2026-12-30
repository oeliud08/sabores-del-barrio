// Login form for restaurant owners, by business email.
// Calls login() from services/api.js; the token is saved there.
import { useState } from "react";
import { login, resendVerification } from "../services/api";
import { PasswordResetRequestForm } from "./PasswordResetForms";
import "./AuthForm.css";

export default function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [notice, setNotice] = useState("");
  const [showReset, setShowReset] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      onSuccess();
    } catch (err) {
      setError(err.message);
      setNeedsVerification(err.code === "email_not_verified");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setNotice("");
    try {
      const data = await resendVerification(email);
      setNotice(data.message);
    } catch (err) {
      setError(err.message);
    }
  }
  if (showReset) {
    return (
      <PasswordResetRequestForm
        initialEmail={email}
        onBack={() => setShowReset(false)}
      />
    );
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
      {notice && <p className="form-success show">{notice}</p>}
      {needsVerification && (
        <button type="button" className="btn-resend" onClick={handleResend}>
          <i className="bi bi-envelope-arrow-up"></i> Reenviar correo de
          confirmación
        </button>
      )}
      <button
        type="button"
        className="btn-link"
        onClick={() => setShowReset(true)}
      >
        ¿Olvidaste tu contraseña?
      </button>
      <button type="submit" className="btn btn-accent" disabled={loading}>
        {loading ? " Entrando..." : " Entrar a mi panel"}
      </button>
    </form>
  );
}
