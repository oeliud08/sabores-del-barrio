import "./RestaurantCard.css";

// RestaurantCard component: one restaurant in the grid.
// Props: restaurant, onClick (opens the detail view).
export default function RestaurantCard({ restaurant, onClick, distance }) {
  const prices = restaurant.menu_items.map((item) => Number(item.price));
  const minPrice = prices.length ? Math.min(...prices) : null;
  const maxPrice = prices.length ? Math.max(...prices) : null;

  // WhatsApp link: prewritten message, encoded for the URL.
  const message = encodeURIComponent(
    `Hola ${restaurant.name}, vi su negocio en Sabores del Barrio y quiero hacer un pedido.`,
  );
  const whatsappUrl = `https://wa.me/${restaurant.whatsapp}?text=${message}`;
  const cover = (restaurant.photos && restaurant.photos[0]) || 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80';
  return (
    <article className="card" onClick={onClick}>
      <div className="card-photo">
        {restaurant.name.charAt(0)}
        <span
          className={`badge-open ${restaurant.is_open ? "is-open" : "is-closed"}`}
        >
          ● {restaurant.is_open ? "Abierto" : "Cerrado"}
        </span>
        {minPrice !== null && (
          <span className="badge-price">
            ${minPrice} – ${maxPrice}
          </span>
        )}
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
          onClick={(e) => e.stopPropagation()}
        >
          <i className="bi bi-whatsapp"></i>
          WhatsApp
        </a>
      </div>
    </article>
  );
}
