// Registration form for restaurant owners.
// Calls register() from services/api.js; the token is saved there.
import { useState } from "react";
import { register } from "../services/api";
import "./AuthForm.css";

export default function RegisterForm() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    // Validate before calling the API so a username with spaces
    // does not consume the registration throttle quota.
    if (/\s/.test(username.trim())) {
      setError(
        "El usuario va todo junto, sin espacios. Ejemplo: camaronloco"
      );
      return;
    }
    setLoading(true);
    try {
      await register(username, email, password);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  if (done) {
    return (
      <div>
        <p className="form-success show">
          <i className="bi bi-envelope-check"></i> Cuenta creada. Te enviamos un
          correo a <b>{email}</b>. Ábrelo y confirma tu registro para poder
          entrar a tu panel.
        </p>
        <p className="hint">
          El enlace vence en 24 horas. Si no lo ves, revisa la carpeta de spam.
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="register-user">Usuario</label>
        <input
          id="register-user"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoComplete="username"
          aria-describedby="register-user-hint"
        />
        <p className="hint" id="register-user-hint">
          Todo junto, sin espacios. Ejemplo: camaronloco
        </p>
      </div>
      <div className="field">
        <label htmlFor="register-email">Correo</label>
        <input
          id="register-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>
      <div className="field">
        <label htmlFor="register-pass">Contraseña</label>
        <div className="input-wrap">
          <input
            id="register-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
        <p className="hint">Mínimo 8 caracteres.</p>
      </div>
      {error && <p className="form-error show">{error}</p>}
      <button type="submit" className="btn btn-accent" disabled={loading}>
        <i className="bi bi-person-plus"></i>
        {loading ? " Creando cuenta..." : " Crear mi cuenta"}
      </button>
    </form>
  );
}
