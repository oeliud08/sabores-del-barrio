// Dashboard: dark design from the reference screenshot.
// Top: brand + open badge + logout. Header card: photo, name, hours, open toggle.
// Tabs: Mi negocio / Horario / Envío y pago / Menú y precios.
// Left: the form section for the active tab. Right: live preview,
// "Así lo ven los clientes en el catálogo", built from the saved restaurant + menu.
// No demo data: the preview shows only the owner's own saved restaurant.
import { useEffect, useState } from "react";
import {
  getMyRestaurant,
  getMyMenu,
  setMyRestaurantOpen,
  logout,
} from "../services/api";
import RestaurantForm from "../components/RestaurantForm";
import { loadPhotos, SAMPLE_PHOTOS } from "../services/photos";
import MenuEditor from "../components/MenuEditor";
import "./Dashboard.css";

const TABS = [
  { id: "negocio", label: "Mi negocio" },
  { id: "horario", label: "Horario" },
  { id: "envio", label: "Envío y pago" },
  { id: "menu", label: "Menú y precios" },
];

const COVER = SAMPLE_PHOTOS[0];

// "18:30" -> "6:30 PM"
function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

function Preview({ restaurant, menu, photos }) {
  const slides = photos && photos.length > 0 ? photos : [COVER];
  const [active, setActive] = useState(0);

  // Crossfade: advance one photo every 5 seconds, only when there is more than one.
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(
      () => setActive((a) => (a + 1) % slides.length),
      5000,
    );
    return () => clearInterval(timer);
  }, [slides.length]);

  if (!restaurant) return null;
  const prices = menu
    .map((i) => Number(i.price))
    .filter((n) => !Number.isNaN(n));
  const range =
    prices.length > 0
      ? `$${Math.min(...prices)} – $${Math.max(...prices)}`
      : "";
  const message = `Hola ${restaurant.name}, quiero hacer un pedido.`;
  const waLink = `https://wa.me/${restaurant.whatsapp}?text=${encodeURIComponent(message)}`;
  return (
    <div>
      <div className="preview-card">
        <div className="preview-cover">
          <div className="carousel slide carousel-fade preview-carousel">
            <div className="carousel-inner">
              {slides.map((src, i) => (
                <div
                  key={i}
                  className={`carousel-item ${i === active ? "active" : ""}`}
                >
                  {/* Carrusel de fotos */}
                  <div className="carousel slide carousel-fade preview-carousel">
                    <div className="carousel-inner">
                      {slides.map((src, i) => (
                        <div
                          key={i}
                          className={`carousel-item ${i == active ? "active" : ""}`}
                        >
                          <img
                            className="preview-photo"
                            src={src}
                            alt={restaurant.name}
                          />
                        </div>
                      ))}
                    </div>
                    {slides.lenght > 1 && (
                      <div className="carousel-dots">
                        {slides.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            className={i === active ? "dot active" : "dot"}
                            onClick={() => setActive(i)}
                            aria-label={`Foto ${i + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {slides.length > 1 && (
              <div className="carousel-dots">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={i === active ? "dot active" : "dot"}
                    onClick={() => setActive(i)}
                    aria-label={`Foto ${i + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
          {range && <span className="preview-range">{range}</span>}
          <span
            className={restaurant.is_open ? "preview-open" : "preview-closed"}
          >
            {restaurant.is_open ? "Abierto ahora" : "Cerrado ahora"}
          </span>
        </div>
        <div className="preview-body">
          <div className="preview-cat">{restaurant.category}</div>
          <h3>{restaurant.name}</h3>
          <p className="preview-meta">
            <i className="bi bi-geo-alt-fill"></i> {restaurant.address}
          </p>
          <p>{restaurant.description}</p>
          <p className="preview-meta">
            <i className="bi bi-clock"></i> {restaurant.days} ·{" "}
            {formatTime(restaurant.opens_at)} a{" "}
            {formatTime(restaurant.closes_at)}
          </p>
          <p className="preview-meta">
            {restaurant.delivery_info} · {restaurant.payment_methods}
          </p>
          <h4>MENÚ · PRECIOS EN MXN</h4>
          <ul className="preview-menu">
            {menu.map((item) => (
              <li key={item.id}>
                <span>
                  {item.name}
                  {item.is_sold_out && <em> Agotado</em>}
                </span>
                <strong>${item.price}</strong>
              </li>
            ))}
            {menu.length === 0 && <li>Aún no tienes platillos.</li>}
          </ul>
          <a
            className="btn btn-wa preview-wa"
            href={waLink}
            target="_blank"
            rel="noreferrer"
          >
            <i className="bi bi-whatsapp"></i> Pedir por WhatsApp
          </a>
        </div>
      </div>
      <div className="preview-card how">
        <h4>
          <i className="bi bi-chat-dots"></i> Cómo te piden
        </h4>
        <p>Sin pedidos dentro de la página.</p>
        <p>
          El cliente toca “Pedir por WhatsApp” en tu tarjeta del catálogo y se
          le abre un chat contigo con este mensaje ya escrito:
        </p>
        <p className="how-msg">“{message}”</p>
        <a
          className="btn btn-wa preview-wa"
          href={waLink}
          target="_blank"
          rel="noreferrer"
        >
          <i className="bi bi-whatsapp"></i> Probar mi botón de WhatsApp
        </a>
      </div>
    </div>
  );
}

export default function Dashboard({ onLogout }) {
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [status, setStatus] = useState("Cargando tu restaurante...");
  // Tabs are only navigation: they scroll to the section, they do not swap it.
  // The page is continuous: Mi negocio, Horario, Envío y pago, Menú y precios.
  const [activeTab, setActiveTab] = useState("negocio");

  function scrollToTab(id) {
    setActiveTab(id);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const [cover, setCover] = useState(COVER);

  function loadMenu() {
    getMyMenu()
      .then(setMenu)
      .catch(() => setMenu([]));
  }

  function loadRestaurant() {
    getMyRestaurant()
      .then((data) => {
        setRestaurant(data);
        setCover(loadPhotos(data.id)[0] || COVER);
        setStatus("");
        loadMenu();
      })
      .catch(() => {
        // 404 means the owner has no restaurant yet; that is expected.
        setRestaurant(null);
        setStatus("");
      });
  }

  useEffect(() => {
    loadRestaurant();
  }, []);

  const [toggling, setToggling] = useState(false);

  // Open/close switch: PATCH only is_open, update the UI at once,
  // and roll back if the server rejects it.
  async function handleToggleOpen() {
    if (!restaurant || toggling) return;
    const next = !restaurant.is_open;
    setToggling(true);
    setRestaurant((r) => (r ? { ...r, is_open: next } : r));
    try {
      await setMyRestaurantOpen(next);
      loadRestaurant();
    } catch (err) {
      setRestaurant((r) => (r ? { ...r, is_open: !next } : r));
      setStatus(err.message);
    } finally {
      setToggling(false);
    }
  }

  function handleLogout() {
    logout();
    onLogout();
  }

  return (
    <div className="panel-wrap">
      <div className="topbar">
        <div className="brand-row">
          <div className="brand-mark">
            <i className="bi bi-shop"></i>
          </div>
          <div>
            <div className="brand-name">Sabores del Barrio</div>
            <div className="brand-sub">Panel de restaurantes</div>
          </div>
        </div>
        <div className="topbar-right">
          {restaurant && (
            <span
              className={restaurant.is_open ? "open-badge" : "closed-badge"}
            >
              {restaurant.is_open ? "Abierta ahora" : "Cerrada ahora"}
            </span>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right"></i> Salir
          </button>
        </div>
      </div>

      <main className="panel-main">
        {status && <p>{status}</p>}

        {restaurant && (
          <section className="card header-card">
            <img className="header-photo" src={cover} alt={restaurant.name} />
            <div className="header-info">
              <div className="preview-cat">{restaurant.category}</div>
              <h1>{restaurant.name}</h1>
              <p className="sub">
                {restaurant.address} · {restaurant.days} ·{" "}
                {formatTime(restaurant.opens_at)} a{" "}
                {formatTime(restaurant.closes_at)}
              </p>
              <div className="open-toggle">
                <button
                  type="button"
                  className={restaurant.is_open ? "switch on" : "switch"}
                  onClick={handleToggleOpen}
                  disabled={toggling}
                  aria-pressed={restaurant.is_open}
                  aria-label="Abrir o cerrar la tienda"
                >
                  <span />
                </button>
                <div>
                  <strong>
                    {restaurant.is_open
                      ? "Estás abierto ahora"
                      : "Estás cerrado ahora"}
                  </strong>
                  <p>
                    Apágalo si hoy no vas a abrir, aunque sea tu horario. El
                    catálogo lo muestra al momento.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {restaurant && (
          <nav className="tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={activeTab === t.id ? "tab active" : "tab"}
                onClick={() => scrollToTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        )}

        <div className="panel-grid">
          <div>
            <RestaurantForm restaurant={restaurant} onSaved={loadRestaurant} />
            {restaurant ? (
              <section className="card" id="menu">
                <h2>
                  <i className="bi bi-card-list"></i> Menú y precios
                </h2>
                <p className="sub">
                  Agrega, edita y marca agotados tus platillos.
                </p>
                <MenuEditor menu={menu} onChanged={loadMenu} />
              </section>
            ) : (
              <p className="sub">
                Crea tu tienda para poder agregar platillos.
              </p>
            )}
          </div>

          <aside>
            <p className="preview-title">
              Así lo ven los clientes en el catálogo
            </p>
            {restaurant ? (
              <Preview
                restaurant={restaurant}
                menu={menu}
                photos={restaurant.photos}
              />
            ) : (
              <p className="sub">
                Tu vista previa aparecerá aquí cuando crees tu tienda.
              </p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
