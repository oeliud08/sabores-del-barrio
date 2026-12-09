import { useState, useEffect } from "react";
import "./WelcomeModal.css";

export default function WelcomeModal({ open, close }) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const finish = () => {
    //With this code the page will remember if
    //client already saw it and will not beeing displayed again
    localStorage.setItem("sabores_bienvenida_visita", "1");
    onclose();
  };

  return (
    <div className="welcome-overlay" onClick={finish}>
      <div className="welcome-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="welcome-close"
          onClick={finish}
          aria-label="Cerrar"
        >
          ✕
        </button>

        {step === 0 ? (
          <>
            <div className="welcome-mark">
              <i className="bi bi-shop"></i>
            </div>
            <h2>¡Hola, vecino!</h2>
            <p className="welcome-lead">
              Somos <strong>Sabores del Barrio</strong>, la comida de tu colonia
              en un solo lugar, sin mensajes repetidos.
            </p>
            <p>
              Aquí ves los menús de los negocios de Col. San José y Privadas, y
              pides directo por WhatsApp.
            </p>
            <button
              type="button"
              className="btn-welcome"
              onClick={() => setStep(1)}
            >
              Cómo funciona <i className="bi bi-arrow-right"></i>
            </button>
          </>
        ) : (
          <>
            <h2>Así de fácil se pide</h2>
            <p className="welcome-lead">Tres pasos y tu antojo va en camino.</p>
            <ol className="welcome-steps">
              <li>
                <i className="bi bi-geo-alt-fill"></i>
                <div>
                  <strong>Activa tu ubicación</strong>
                  <span>
                    Vemos solo los negocios abiertos cerca de ti, a menos de 15
                    km.
                  </span>
                </div>
              </li>
              <li>
                <i className="bi bi-card-list"></i>
                <div>
                  <strong>Elige tu antojo</strong>
                  <span>
                    Toca cualquier tarjeta para ver el menú completo y los
                    precios de hoy.
                  </span>
                </div>
              </li>
              <li>
                <i className="bi bi-whatsapp"></i>
                <div>
                  <strong>Pide por WhatsApp</strong>
                  <span>
                    Tu pedido llega directo al negocio, sin comisiones ni
                    intermediarios.
                  </span>
                </div>
              </li>
            </ol>
            <button type="button" className="btn-welcome" onClick={finish}>
              Empezar a explorar
            </button>
          </>
        )}

        <div className="welcome-dots">
          <button
            type="button"
            className={step === 0 ? "dot active" : "dot"}
            onClick={() => setStep(0)}
            aria-label="Bienvenida"
          />
          <button
            type="button"
            className={step === 1 ? "dot active" : "dot"}
            onClick={() => setStep(1)}
            aria-label="Cómo funciona"
          />
        </div>
      </div>
    </div>
  );
}
