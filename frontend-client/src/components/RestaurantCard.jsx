import './RestaurantCard.css'

// RestaurantCard component: one restaurant in the grid.
// Props: restaurant, onClick (opens the detail view).
export default function RestaurantCard({ restaurant, onClick }) {
  const prices = restaurant.menu_items.map((item) => Number(item.price))
  const minPrice = prices.length ? Math.min(...prices) : null
  const maxPrice = prices.length ? Math.max(...prices) : null

  return (
    <article className="card" onClick={onClick}>
      <div className="card-photo">
        {restaurant.name.charAt(0)}
        <span className={`badge-open ${restaurant.is_open ? 'is-open' : 'is-closed'}`}>
          ● {restaurant.is_open ? 'Abierto' : 'Cerrado'}
        </span>
        {minPrice !== null && (
          <span className="badge-price">${minPrice} – ${maxPrice}</span>
        )}
      </div>
      <div className="card-body">
        <div className="card-row">
          <span className="card-cat">{restaurant.category}</span>
          <span className="card-hours">🕐 {restaurant.opens_at} – {restaurant.closes_at}</span>
        </div>
        <h3>{restaurant.name}</h3>
        <p className={`card-status ${restaurant.is_open ? 'is-open' : 'is-closed'}`}>
          {restaurant.is_open ? 'Abierto ahora' : 'Cerrado'}
        </p>
        <p className="card-desc">{restaurant.description}</p>
        <div className="card-tags">
          <span className="tag">{restaurant.delivery_info}</span>
          <span className="tag">{restaurant.payment_methods}</span>
        </div>
      </div>
      <div className="card-actions">
        <button type="button" className="btn-menu">Ver menú</button>
        <a
          className="btn-wa"
          href={`https://wa.me/${restaurant.whatsapp}`}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          WhatsApp
        </a>
      </div>
    </article>
  )
}