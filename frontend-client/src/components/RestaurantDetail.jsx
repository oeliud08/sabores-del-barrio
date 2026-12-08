import "./RestaurantDetail.css";

// RestaurantDetail component: detail card when a restaurant is clicked.
// Props: restaurant (null means closed), onClose.
export default function RestaurantDetail({ restaurant, onClose }) {
  if (!restaurant) return null;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-photo">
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
            <p>📍 {restaurant.address}</p>
          </div>
        </div>

        <div className="sheet-body">
          <p className="sheet-desc">{restaurant.description}</p>

          <div className="info-box">
            <div className="ic">🕐</div>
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
            <div className="ic">🛵</div>
            <div>
              <h4>Entrega y pago</h4>
              <p>
                {restaurant.delivery_info} · {restaurant.payment_methods}
              </p>
            </div>
          </div>

          <div className="menu-head">
            <h3>🍽️ MENÚ DESTACADO</h3>
            <span>Precios en MXN</span>
          </div>
          <ul className="menu-list">
            {restaurant.menu_items.map((item) => (
              <li key={item.id}>
                <span className="menu-name">
                  {item.name}
                  {item.is_daily_special ? " · Menú del día" : ""}
                  {item.is_sold_out ? " (Agotado)" : ""}
                </span>
                <span className="dots" />
                <span className="price">${item.price}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="sheet-foot">
          <a
            className="btn-wa-big"
            href={`https://wa.me/${restaurant.whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            Hacer pedido por WhatsApp
          </a>
          <small>
            El pedido y el pago se arreglan directo con {restaurant.name}.
          </small>
        </div>
      </div>
    </div>
  );
}
