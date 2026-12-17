// RestaurantDetail: the one restaurant card used in BOTH places, so the
// client catalog and the panel preview ("Así lo ven los clientes") are
// identical. Photos come in through the `photos` prop: in the panel it is
// loadPhotos(restaurant.id) (the owner's uploads); in the client it is the
// cover from the API once the backend has a photo field.
// Photos crossfade automatically every 5 s (Bootstrap .carousel-fade style).
import { useState, useEffect } from 'react';
import './RestaurantDetail.css';

const DEFAULT_PHOTO =
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80';

// "18:30" -> "6:30 PM"
function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

export default function RestaurantDetail({ restaurant, menu, photos, distance, onClose }) {
  const items = menu || restaurant.menu_items || [];
  const slides = photos && photos.length > 0 ? photos : [DEFAULT_PHOTO];
  const [active, setActive] = useState(0);

  // Crossfade: advance one photo every 5 seconds, only when there is more than one.
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => setActive((a) => (a + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const prices = items.map((i) => Number(i.price)).filter((n) => !Number.isNaN(n));
  const range = prices.length > 0 ? `$${Math.min(...prices)} – $${Math.max(...prices)}` : '';
  const message = `Hola ${restaurant.name}, vi su negocio en Sabores del Barrio y quiero hacer un pedido.`;
  const waLink = `https://wa.me/${restaurant.whatsapp}?text=${encodeURIComponent(message)}`;

  return (
    <div className="detail-card">
      <div className="carousel slide carousel-fade detail-carousel">
        <div className="carousel-inner">
          {slides.map((src, i) => (
            <div key={i} className={`carousel-item ${i === active ? 'active' : ''}`}>
              <img src={src} className="detail-photo" alt={restaurant.name} />
            </div>
          ))}
        </div>
        <span className={restaurant.is_open ? 'detail-badge-open' : 'detail-badge-closed'}>
          {restaurant.is_open ? 'Abierto ahora' : 'Cerrado ahora'}
        </span>
        {range && <span className="detail-badge-range">{range}</span>}
        {slides.length > 1 && (
          <div className="carousel-dots">
            {slides.map((_, i) => (
              <button key={i} type="button" className={i === active ? 'dot active' : 'dot'} onClick={() => setActive(i)} aria-label={`Foto ${i + 1}`} />
            ))}
          </div>
        )}
      </div>

      <div className="detail-body">
        <div className="detail-cat">{restaurant.category}</div>
        <h2>{restaurant.name}</h2>
        {onClose && (
          <button type="button" className="detail-close" onClick={onClose} aria-label="Cerrar">
            <i className="bi bi-x-lg"></i>
          </button>
        )}
        <p className="detail-address"><i className="bi bi-geo-alt-fill"></i> {restaurant.address}</p>
        {distance !== null && distance !== undefined && (
          <p className="detail-distance"><i className="bi bi-geo-alt-fill"></i> a {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}</p>
        )}
        <p className="detail-desc">{restaurant.description}</p>
        <p className="detail-hours"><i className="bi bi-clock"></i> {restaurant.days} · {formatTime(restaurant.opens_at)} a {formatTime(restaurant.closes_at)}</p>
        <p className="detail-meta">{restaurant.delivery_info} · {restaurant.payment_methods}</p>

        <h3>MENÚ · PRECIOS EN MXN</h3>
        <ul className="detail-menu">
          {items.map((item) => (
            <li key={item.id}>
              <span>{item.name} {item.is_sold_out && <em className="sold-out">Agotado</em>}</span>
              <strong>${Number(item.price).toFixed(2)}</strong>
            </li>
          ))}
        </ul>

        <a className="btn btn-wa detail-wa" href={waLink} target="_blank" rel="noreferrer">
          <i className="bi bi-whatsapp"></i> Pedir por WhatsApp
        </a>
      </div>
      
    </div>
    
  );
}