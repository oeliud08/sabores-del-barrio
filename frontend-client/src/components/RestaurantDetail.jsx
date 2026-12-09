import "./RestaurantDetail.css";
import { useState, useEffect } from "react";

// RestaurantDetail component: detail card when a restaurant is clicked.
// Props: restaurant (null means closed), onClose.
export default function RestaurantDetail({ restaurant, onClose }) {
  if (!restaurant) return null;
  const slides = (restaurant.photos && restaurant.photos.length > 0)
    ? restaurant.photos
    :['https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80']
  
  const [active, setActive] = useState(0)

  //Crossfade: will change photo every 5 seconds
  useEffect(() =>{
    if (slides.length <= 1) return;
    const timer = setInterval(() => setActive((a) => (a + 1) % slides.length), 5000)
    return () => clearInterval(timer);
  }, [slides.length])
  // WhatsApp link: prewritten message, encoded for the URL.
  const message = encodeURIComponent(
    `Hola ${restaurant.name}, vi su negocio en Sabores del Barrio y quiero hacer un pedido.`,
  );
  const whatsappUrl = `https://wa.me/${restaurant.whatsapp}?text=${message}`;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-photo">
          <div className="carousel slide carousel-fade detail-carousel">
            <div className="carousel-inner">
              {slides.map((src, i) => (
                <div key={i}className={`carousel-item ${i == active ? 'active' : ''}`}>
                  <img src={src} className="detail-photo" alt={restaurant.name}></img>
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
            <p><i className="bi bi-geo-alt-fill"></i> {restaurant.address}</p>
          </div>
        </div>

        <div className="sheet-body">
          <p className="sheet-desc">{restaurant.description}</p>

          <div className="info-box">
            <div className="ic"><i className="bi bi-clock"></i></div>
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
            <div className="ic"><i className="bi bi-bicycle"></i></div>
            <div>
              <h4>Entrega y pago</h4>
              <p>
                {restaurant.delivery_info} · {restaurant.payment_methods}
              </p>
            </div>
          </div>

          <div className="menu-head">
            <h3><i className="bi bi-card-list"></i> MENÚ DESTACADO</h3>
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
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
          >
            <i className="bi bi-whatsapp"></i>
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
