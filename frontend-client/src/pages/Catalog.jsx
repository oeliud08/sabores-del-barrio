import { useEffect, useMemo, useRef, useState } from "react";
import {
  getRestaurants,
  trackRestaurantEvent,
  createRestaurantOrder,
} from "../services/api";
import {
  getPermissionState,
  getCurrentLocation,
  watchLocation,
  stopWatching,
  distanceKm,
  MAX_DISTANCE_KM,
} from "../services/location";
import Header from "../components/Header";
import FilterPills from "../components/FilterPills";
import RestaurantCard from "../components/RestaurantCard";
import RestaurantDetail from "../components/RestaurantDetail";
import LocationModal from "../components/LocationModal";
import "./Catalog.css";
import WelcomeModal from "../components/WelcomeModal";
import ThanksModal from "../components/ThanksModal";
import eliudSystemsLogo from "../assets/eliudsystems-logo.svg";

// Catalog page: loads restaurants and composes the components.
// It owns the state. The components only show what they receive.
// SearchBar is rendered only inside Header, never here.
// Location is also owned here: label shown in Header, modal shown on load.
export default function Catalog() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  // Selected restaurant for the detail view. Null means closed.
  const [selected, setSelected] = useState(null);

  // Real-time location state. Default label is the home zone until detected.
  const [locationLabel, setLocationLabel] = useState(
    "Col. San José y Privadas",
  );
  const [location, setLocation] = useState(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const watchIdRef = useRef(null);
  const [showWelcome, setShowWelcome] = useState(
    () => !localStorage.getItem("sabores_bienvenida_vista"),
  );
  // useState to show thanks modal
  const [showThanks, setShowThanks] = useState(false);
  const [thanksName, setThanksName] = useState("");

  // Opening the detail is a real "vista de ficha" for the Panel.
  function openDetail(restaurant) {
    setSelected(restaurant);
    trackRestaurantEvent(restaurant.id, "detail_view");
  }

  // Both WhatsApp buttons call this. It records the click, and
  // when the detail sends selected items, also the armed order.
  async function openThanks(restaurant, items = [], guest = null) {
    trackRestaurantEvent(restaurant.id, "whatsapp_click");
    let order = null;
    if (items.length > 0) {
      // The order is saved for the restaurant Pedidos inbox and
      // Django records the Panel statistics for it.
      order = await createRestaurantOrder(restaurant.id, items, guest);
    }
    setThanksName(restaurant.name);
    setShowThanks(true);
    return order;
  }

  // Start real-time tracking and keep the label updated on every move.
  const startWatching = () => {
    if (watchIdRef.current != null) return;
    watchIdRef.current = watchLocation((pos) => {
      setLocation({ lat: pos.lat, lon: pos.lon });
      setLocationLabel(pos.label);
    });
  };

  // "Permitir ubicación" in the modal: this click triggers the browser prompt.
  const handleAllowLocation = async () => {
    setShowLocationModal(false);
    try {
      const pos = await getCurrentLocation();
      setLocation({ lat: pos.lat, lon: pos.lon });
      setLocationLabel(pos.label);
      setLocationDenied(false);
      startWatching();
    } catch (err) {
      // err.code 1 = user denied the browser prompt.
      if (err.code === 1) {
        setLocationDenied(true);
        setShowLocationModal(true);
      }
    }
  };

  // On load: if we already have permission, track silently.
  // If not, show our modal explaining why we need it.
  useEffect(() => {
    getPermissionState().then((state) => {
      if (state === "granted") {
        startWatching();
      } else if (state === "denied") {
        setLocationDenied(true);
        setShowLocationModal(true);
      } else {
        setShowLocationModal(true);
      }
    });
    return () => stopWatching(watchIdRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the catalog, then refetch every 30 seconds, so a card appears
  // in the client page soon after its owner opens the store.
  useEffect(() => {
    let alive = true;
    const load = () => {
      getRestaurants()
        .then((data) => {
          if (!alive) return;
          setRestaurants(data);
          setLoading(false);
        })
        .catch((err) => {
          if (!alive) return;
          setError(err.message);
          setLoading(false);
        });
    };
    let timer = null;
    const startPolling = () => {
      if (timer !== null) return;
      timer = setInterval(load, 30000);
    };
    const stopPolling = () => {
      if (timer === null) return;
      clearInterval(timer);
      timer = null;
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopPolling();
      } else {
        load();
        startPolling();
      }
    };
    load();
    if (document.visibilityState !== "hidden") startPolling();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      alive = false;
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);
  // Distance from the client to each restaurant, in km.
  // A restaurant without saved coordinates has no distance: it is shown,
  // because its distance cannot be measured yet.
  const withDistance = useMemo(() => {
    return restaurants.map((r) => {
      const hasCoords = r.latitude != null && r.longitude != null;
      const distance =
        location && hasCoords
          ? distanceKm(
              location.lat,
              location.lon,
              Number(r.latitude),
              Number(r.longitude),
            )
          : null;
      return { ...r, distance };
    });
  }, [restaurants, location]);

  const categories = useMemo(() => {
    const list = [...new Set(restaurants.map((r) => r.category))];
    return ["Todos", ...list];
  }, [restaurants]);

  // Businesses a client can actually see before search/category filters:
  // open and inside the catalog radius. Restaurants without coordinates
  // keep the existing visible behavior because distance is unknown.
  const nearbyOpen = useMemo(() => {
    return withDistance.filter((restaurant) => {
      if (!restaurant.is_open) return false;
      if (restaurant.distance !== null && restaurant.distance > MAX_DISTANCE_KM)
        return false;
      return true;
    });
  }, [withDistance]);

  const filtered = useMemo(() => {
    const text = search.toLowerCase();
    return nearbyOpen.filter((restaurant) => {
      const haystack = [
        restaurant.name,
        restaurant.category,
        restaurant.description,
        ...restaurant.menu_items.map((item) => item.name),
      ]
        .join(" ")
        .toLowerCase();
      if (text && !haystack.includes(text)) return false;
      if (category !== "Todos" && restaurant.category !== category) {
        return false;
      }
      return true;
    });
  }, [nearbyOpen, search, category]);

  // Closest first. Restaurants without a distance (no saved coordinates
  // or no client location yet) go last.
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });
  }, [filtered]);

  const hasActiveFilter = search.trim() !== "" || category !== "Todos";
  const nearbyLabel =
    nearbyOpen.length === 1
      ? "1 negocio abierto cerca de ti"
      : `${nearbyOpen.length} negocios abiertos cerca de ti`;
  const sectionCountLabel = hasActiveFilter
    ? `${sorted.length} de ${nearbyOpen.length} ${
        nearbyOpen.length === 1 ? "negocio" : "negocios"
      } cerca`
    : nearbyLabel;


  return (
    <div>
      <Header
        count={nearbyOpen.length}
        search={search}
        onSearchChange={setSearch}
        locationLabel={locationLabel}
        isLocated={location !== null}
        onRequestLocation={() => setShowLocationModal(true)}
      />
      <FilterPills
        categories={categories}
        category={category}
        onCategoryChange={setCategory}
      />
      <main className="wrap">
        <div className="section-head">
          <div>
            <h2>Todos los negocios de la comunidad</h2>
            <p>
              Toca cualquier tarjeta para ver su menú completo o envía WhatsApp
              directo.
            </p>
          </div>
          <span className="count">{sectionCountLabel}</span>
        </div>

        {loading ? (
          <div className="grid" aria-busy="true" aria-label="Cargando restaurantes">
            {[0, 1, 2].map((item) => (
              <div className="card-skeleton" key={item}>
                <div className="skeleton-photo" />
                <div className="skeleton-line skeleton-line-short" />
                <div className="skeleton-line" />
                <div className="skeleton-line skeleton-line-medium" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="empty" role="alert">
            <h3>No se pudo cargar la lista de restaurantes</h3>
            <p>{error}</p>
          </div>
        ) : (
        <div className="grid">
          {sorted.map((restaurant, index) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              distance={restaurant.distance}
              onClick={() => openDetail(restaurant)}
              onWhatsApp={openThanks}
              priority={index === 0}
            />
          ))}
        </div>
        )}

        {!loading && !error && sorted.length === 0 && (
          <div className="empty">
            <h3>Nada con ese antojo por aquí</h3>
            <p>No encontramos negocios con esa búsqueda o filtro.</p>
          </div>
        )}
      </main>

      <RestaurantDetail
        restaurant={selected}
        onClose={() => setSelected(null)}
        onWhatsApp={openThanks}
      />

      <LocationModal
        open={showLocationModal}
        denied={locationDenied}
        onAllow={handleAllowLocation}
        onClose={() => setShowLocationModal(false)}
      />
      <WelcomeModal open={showWelcome} onClose={() => setShowWelcome(false)} />
      <ThanksModal
        open={showThanks}
        restaurantName={thanksName}
        onClose={() => setShowThanks(false)}
      />
      <footer className="donate-footer">
        <p>
          <strong>
            Sabores del Barrio es un proyecto independiente para ayudar a la
            comunidad.
          </strong>{" "}
          Las donaciones ayudan a mantener la página a flote.
        </p>
        <a
          className="donate-link"
          href="https://www.paypal.com/donate/?hosted_button_id=9VV7HNHNWANL8"
          target="_blank"
          rel="noreferrer"
        >
          <i className="bi bi-paypal"></i> Donar con PayPal
        </a>
      </footer>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <a
              className="site-footer-logo"
              href="https://eliudsystems.onrender.com/#inicio"
              target="_blank"
              rel="noreferrer"
            >
              <img
                loading="lazy"
                decoding="async"
                className="eliud-logo-img"
                src={eliudSystemsLogo}
                alt="EliudSystems"
              />
            </a>
            <p className="site-footer-tagline">
              Custom software for your business.
            </p>
          </div>
          <nav className="site-footer-links">
            <a href="#">Catálogo</a>
            <a
              href={
                import.meta.env.VITE_RESTAURANTE_URL || "http://localhost:5174/"
              }
            >
              Sumar mi negocio
            </a>
            <a
              href="https://eliudsystems.onrender.com/#inicio"
              target="_blank"
              rel="noreferrer"
            >
              Contacto
            </a>
          </nav>
          <p className="site-footer-copy">
            © {new Date().getFullYear()} Sabores del Barrio · Creado por{" "}
            <a
              href="https://eliudsystems.onrender.com/#inicio"
              target="_blank"
              rel="noreferrer"
              style={{ color: "#fff" }}
            >
              EliudSystems
            </a>
            <br />
          </p>
        </div>
      </footer>
    </div>
  );
}
