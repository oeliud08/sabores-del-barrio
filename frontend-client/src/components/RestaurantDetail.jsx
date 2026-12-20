import "./RestaurantDetail.css";
import { useState, useEffect, useRef } from "react";

// RestaurantDetail component: detail card when a restaurant is clicked.
// Props: restaurant (null means closed), onClose.
export default function RestaurantDetail({ restaurant, onClose, onWhatsApp }) {
  const slides =
    restaurant?.photos && restaurant.photos.length > 0
      ? restaurant.photos
      : [
          "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80",
        ];

  const [active, setActive] = useState(0);
  const [quantities, setQuantities] = useState({});
  const [selectedDish, setSelectedDish] = useState(null);
  const dishCloseRef = useRef(null);
  const dishTriggerRef = useRef(null);

  const closeDishPhoto = () => {
    setSelectedDish(null);
    // Return focus to the thumbnail that opened the viewer.
    dishTriggerRef.current?.focus();
  };

  useEffect(() => {
    if (!selectedDish) return undefined;
    dishCloseRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeDishPhoto();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedDish]);

  // Lock page scroll while the detail sheet is open.
  useEffect(() => {
    if (!restaurant) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [restaurant]);

  useEffect(() => {
    setQuantities({}); // resetea cantidades al cambiar de restaurante
  }, [restaurant?.id]);

  const changeQty = (id, delta) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta),
    }));
  };

  const menu = restaurant?.menu_items || [];
  const totalItems = menu.reduce(
    (sum, item) => sum + (quantities[item.id] || 0),
    0,
  );
  const totalPrice = menu.reduce(
    (sum, item) => sum + (quantities[item.id] || 0) * Number(item.price),
    0,
  );

  // Whatsapp message with the selected products
  // quantity and total
  const buildWhatsAppMessage = () => {
    const lines = menu
      .filter((item) => (quantities[item.id] || 0) > 0)
      .map(
        (item) =>
          `• ${quantities[item.id]}x ${item.name} — $${(quantities[item.id] * Number(item.price)).toFixed(2)}`,
      );
    if (lines.length === 0) {
      return `Hola ${restaurant.name}, vi su negocio en Sabores del Barrio y quiero hacer un pedido.`;
    }
    return (
      `Hola ${restaurant.name}, me gustaría ordenar estos productos:\n\n` +
      lines.join("\n") +
      `\n\nTotal: $${totalPrice.toFixed(2)}\n\nPedido desde Sabores del Barrio.`
    );
  };

  // Crossfade: will change photo every 5 seconds
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(
      () => setActive((a) => (a + 1) % slides.length),
      5000,
    );
    return () => clearInterval(timer);
  }, [slides.length]);

  // WhatsApp link: prewritten message, encoded for the URL.
  const message = encodeURIComponent(
    `Hola ${restaurant?.name}, vi su negocio en Sabores del Barrio y quiero hacer un pedido.`,
  );
  const whatsappUrl = `https://wa.me/${restaurant?.whatsapp}?text=${message}`;

  if (!restaurant) return null;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-photo">
          <div className="carousel slide carousel-fade detail-carousel">
            <div className="carousel-inner">
              {slides.map((src, i) => (
                <div
                  key={i}
                  className={`carousel-item ${i == active ? "active" : ""}`}
                >
                  <img
                    src={src}
                    className="detail-photo"
                    alt={restaurant.name}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="sheet-badges">
            <span
              className={`detail-badge-open ${restaurant.is_open ? "is-open" : "is-closed"}`}
            >
              ● {restaurant.is_open ? "Abierto ahora" : "Cerrado"}
            </span>
            <span className="detail-badge-cat">{restaurant.category}</span>
          </div>
          <button type="button" className="sheet-close" onClick={onClose}>
            ✕
          </button>
          <div className="sheet-title">
            <h2>{restaurant.name}</h2>
            <p>
              <i className="bi bi-geo-alt-fill"></i> {restaurant.address}
            </p>
          </div>
        </div>

        <div className="sheet-body">
          <p className="sheet-desc">{restaurant.description}</p>

          <div className="info-box">
            <div className="ic">
              <i className="bi bi-clock"></i>
            </div>
            <div>
              <h4>Horario</h4>
              <p>
                {restaurant.days} · {restaurant.opens_at} a{" "}
                {restaurant.closes_at}
              </p>
              <p>
                {restaurant.is_open
                  ? `Abierto ahora · Cierra ${restaurant.closes_at}`
                  : "Cerrado"}
              </p>
            </div>
          </div>

          <div className="info-box">
            <div className="ic">
              <i className="bi bi-bicycle"></i>
            </div>
            <div>
              <h4>Entrega y pago</h4>
              <p>
                {restaurant.delivery_info} · {restaurant.payment_methods}
              </p>
            </div>
          </div>

          <div className="menu-head">
            <h3>
              <i className="bi bi-card-list"></i> MENÚ DESTACADO
            </h3>
            <span>Precios en MXN</span>
          </div>

          <ul className="menu-list">
            {restaurant.menu_items.map((item) => (
              <li
                key={item.id}
                className={
                  item.is_sold_out ? "menu-card is-sold-out" : "menu-card"
                }
              >
                {item.image ? (
                  <button
                    type="button"
                    className="menu-dish-photo-btn"
                    onClick={(event) => {
                      dishTriggerRef.current = event.currentTarget;
                      setSelectedDish(item);
                    }}
                    aria-label={`Ver foto grande de ${item.name}`}
                  >
                    <img
                      className="menu-dish-photo"
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      width="92"
                      height="92"
                    />
                  </button>
                ) : (
                  <div
                    className="menu-dish-photo menu-dish-photo-empty"
                    aria-hidden="true"
                  >
                    <i className="bi bi-image"></i>
                  </div>
                )}

                <div className="menu-card-body">
                  <div className="menu-card-top">
                    <strong>
                      {item.name}
                      {item.is_daily_special ? " · Menú del día" : ""}
                    </strong>
                    <span className="menu-price">
                      ${Number(item.price).toFixed(2)}
                    </span>
                  </div>

                  {item.description && (
                    <p className="menu-desc">{item.description}</p>
                  )}

                  <div className="menu-card-actions">
                    {item.is_sold_out ? (
                      <span className="soldout-pill">Agotado hoy</span>
                    ) : (
                      item.is_available && (
                        <div className="qty-stepper">
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => changeQty(item.id, -1)}
                            aria-label="Quitar uno"
                          >
                            −
                          </button>
                          <strong className="qty-count">
                            {quantities[item.id] || 0}
                          </strong>
                          <button
                            type="button"
                            className="qty-btn qty-plus"
                            onClick={() => changeQty(item.id, 1)}
                            aria-label="Agregar uno"
                          >
                            +
                          </button>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="sheet-foot">
          <a
            className="btn-wa"
            href={`https://wa.me/${restaurant.whatsapp}?text=${encodeURIComponent(buildWhatsAppMessage())}`}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              onWhatsApp(
                restaurant,
                menu
                  .filter((item) => (quantities[item.id] || 0) > 0)
                  .map((item) => ({
                    menu_item_id: item.id,
                    quantity: quantities[item.id],
                  })),
              )
            }
          >
            <i className="bi bi-whatsapp"></i> Hacer pedido por WhatsApp
          </a>
          <small>
            El pedido y el pago se arreglan directo con {restaurant.name}.
          </small>
        </div>
      </div>

      {selectedDish && (
        <div
          className="dish-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Foto de ${selectedDish.name}`}
          onClick={(event) => {
            event.stopPropagation();
            closeDishPhoto();
          }}
        >
          <figure
            className="dish-lightbox-card"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              ref={dishCloseRef}
              className="dish-lightbox-close"
              onClick={closeDishPhoto}
              aria-label="Cerrar foto"
            >
              ✕
            </button>
            <img
              className="dish-lightbox-photo"
              src={selectedDish.image}
              alt={selectedDish.name}
              decoding="async"
            />
            <figcaption className="dish-lightbox-caption">
              <strong>{selectedDish.name}</strong>
              <span>${Number(selectedDish.price).toFixed(2)}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}