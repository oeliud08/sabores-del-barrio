import "./RestaurantCard.css";
import { useState, useEffect } from "react";

export default function RestaurantCard({ 
  restaurant, onClick, distance, onWhatsApp, priority = false }) {
  const prices = restaurant.menu_items.map((item) => Number(item.price));
  const minPrice = prices.length ? Math.min(...prices) : null;
  const maxPrice = prices.length ? Math.max(...prices) : null;
  const slides = restaurant.photos || [];
  const [active, setActive] = useState(0);
  const [loadedThrough, setLoadedThrough] = useState(0);
  // WhatsApp link: prewritten message, encoded for the URL.
  const message = encodeURIComponent(
    `Hola ${restaurant.name}, vi su negocio en Sabores del Barrio y quiero hacer un pedido.`,
  );
  const whatsappUrl = `https://wa.me/${restaurant.whatsapp}?text=${message}`;

  useEffect(() => {
    setActive(0);
    setLoadedThrough(0);
  }, [restaurant.id]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((current) => {
        const next = (current + 1) % slides.length;
        setLoadedThrough((loaded) => Math.max(loaded, next));
        return next;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <article className="card" onClick={onClick}>
      <div className="card-photo">
        <div className="carousel slide carousel-fade card-carousel">
          <div className="carousel-inner">
            {slides.map((src, i) => (
              <div
                key={i}
                className={`carousel-item ${i === active ? "active" : ""}`}
              >
                {i <= loadedThrough && (
                  <img
                    src={src}
                    className="card-photo-img"
                    alt={restaurant.name}
                    loading={i === 0 && priority ? "eager" : "lazy"}
                    fetchPriority={i === 0 && priority ? "high" : "auto"}
                    decoding="async"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card-body">
        <div className="card-row">
          <span className="card-cat">{restaurant.category}</span>
          <span className="card-hours">
            <span className="card-hours">
              <i className="bi bi-clock"></i> {restaurant.opens_at} –{" "}
              {restaurant.closes_at}
            </span>
          </span>
        </div>
        <h3>{restaurant.name}</h3>
        <p
          className={`card-status ${restaurant.is_open ? "is-open" : "is-closed"}`}
        >
          {restaurant.is_open ? "Abierto ahora" : "Cerrado"}
        </p>
        <p className="card-desc">{restaurant.description}</p>
        {distance !== null && distance !== undefined && (
          <p className="card-distance">
            <i className="bi bi-geo-alt-fill"></i> a{" "}
            {distance < 1
              ? `${Math.round(distance * 1000)} m`
              : `${distance.toFixed(1)} km`}
          </p>
        )}
        <div className="card-tags">
          <span className="tag">{restaurant.delivery_info}</span>
          <span className="tag">{restaurant.payment_methods}</span>
        </div>
      </div>
      <div className="card-actions">
        <button type="button" className="btn-menu">
          Ver menú
        </button>
        <a
          className="btn-wa"
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          
          onClick={(e) => {
            e.stopPropagation();
            onWhatsApp(restaurant);
          }}
        >
          <i className="bi bi-whatsapp"></i>
          WhatsApp
        </a>
      </div>
    </article>  
  );
}
