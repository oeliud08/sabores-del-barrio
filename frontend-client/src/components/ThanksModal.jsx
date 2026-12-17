import "./ThanksModal.css";

import { useEffect, useState } from "react";

export default function ThanksModal({ open, restaurantName, onClose }) {
  const [tip, setTip] = useState(50);
  const [thanked, setThanked] = useState(false);

  useEffect(() => {
    if (open) {
      setTip(50);
      setThanked(false);
    }
  }, [open]);

  if (!open) return null;

  function close() {
    setThanked(false);
    onClose();
  }

  return (
    <div
      className="thanks-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="thanks-modal">
        <button
          type="button"
          className="thanks-close"
          onClick={close}
          aria-label="Cerrar"
        >
          ✕
        </button>

        {!thanked ? (
          <>
            <div className="faces" aria-hidden="true">
              <span className="face f1">
                <i className="bi bi-emoji-smile"></i>
              </span>
              <span className="face f2">
                <i className="bi bi-emoji-laughing"></i>
              </span>
              <span className="face f3">
                <i className="bi bi-emoji-heart-eyes"></i>
              </span>
            </div>

            <h2>¡Gracias por tu confianza!</h2>

            <p className="lead">
              Esta es una página gratuita y tu propina nos ayudaría mucho.
            </p>

            <p className="tip-label">
              Si quieres apoyar, elige tu propina
            </p>

            <div
              className="amounts"
              role="group"
              aria-label="Cantidad de propina"
            >
              <button
                type="button"
                onClick={() => setTip(20)}
                aria-pressed={tip === 20}
              >
                $20
              </button>
              <button
                type="button"
                onClick={() => setTip(50)}
                aria-pressed={tip === 50}
              >
                $50
              </button>
              <button
                type="button"
                onClick={() => setTip(100)}
                aria-pressed={tip === 100}
              >
                $100
              </button>
              <button
                type="button"
                onClick={() => setTip(0)}
                aria-pressed={tip === 0}
              >
                Otra
              </button>
            </div>

            <a
              className="btn-paypal-gold"
              href="https://www.paypal.com/donate/?hosted_button_id=9VV7HNHNWANL8"
              target="_blank"
              rel="noreferrer"
              onClick={() => setThanked(true)}
            >
              <i className="bi bi-paypal"></i>
              <span>
                {tip > 0 ? `Donar $${tip} con PayPal` : "Donar con PayPal"}
              </span>
            </a>

            <button
              type="button"
              className="btn-understood"
              onClick={close}
            >
              Entendido
            </button>

            <button type="button" className="btn-no" onClick={close}>
              Ahora no, gracias
            </button>

            <p className="connecting">
              <i className="bi bi-whatsapp"></i> Conectando con{" "}
              {restaurantName}...
            </p>

            <p className="fineprint">
              Se abrirá PayPal en otra pestaña. Tu pedido por WhatsApp no se
              detiene.
            </p>
          </>
        ) : (
          <div className="thanks-state">
            <div className="big-face">
              <i className="bi bi-emoji-laughing"></i>
            </div>
            <h3>¡Mil gracias por tu propina!</h3>
            <p>
              {tip > 0
                ? `Tu apoyo de $${tip} ayuda a que Sabores del Barrio siga gratis para ti y para todos los negocios de la colonia.`
                : "Tu apoyo ayuda a que Sabores del Barrio siga gratis para ti y para todos los negocios de la colonia."}
            </p>
            <button
              type="button"
              className="btn-understood"
              onClick={close}
            >
              Ver mi pedido
            </button>
            <p className="fineprint">
              Si completas tu donación en PayPal, nos ayudas a mantener la
              página a flote.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}