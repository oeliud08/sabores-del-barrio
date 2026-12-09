import { useEffect, useMemo, useRef, useState } from "react";
import { getRestaurants } from "../services/api";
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
<<<<<<< HEAD
  const [locationDenied, setLocationDenied] = useState(false);
=======
>>>>>>> 962925d43046764c594fa670ca4bab2949830ccc
  const watchIdRef = useRef(null);
  const [showWelcome, setShowWelcome] = useState(
    () => !localStorage.getItem("sabores_bienvenida_vista"),
  );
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
<<<<<<< HEAD
      setLocationDenied(false);
=======
>>>>>>> 962925d43046764c594fa670ca4bab2949830ccc
      startWatching();
    } catch (err) {
      // err.code 1 = user denied the browser prompt.
      if (err.code === 1) {
<<<<<<< HEAD
        setLocationDenied(true);
=======
>>>>>>> 962925d43046764c594fa670ca4bab2949830ccc
        setShowLocationModal(true);
      }
    }
  };

  // On load: if we already have permission, track silently.
  // If not, show the blocking modal explaining why we need it.
  useEffect(() => {
    getPermissionState().then((state) => {
      if (state === "granted") {
        startWatching();
<<<<<<< HEAD
      } else if (state === "denied") {
        setLocationDenied(true);
        setShowLocationModal(true);
      } else {
=======
      } else {
        // No location, no access: show the blocking modal.
>>>>>>> 962925d43046764c594fa670ca4bab2949830ccc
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
    load();
    const timer = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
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

  const filtered = useMemo(() => {
    const text = search.toLowerCase();
    return withDistance.filter((restaurant) => {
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
      // A closed store is hidden from clients. When its owner opens it,
      // the next refetch shows its card again.
      if (!restaurant.is_open) return false;
      if (restaurant.distance !== null && restaurant.distance > MAX_DISTANCE_KM)
        return false;
      return true;
    });
  }, [withDistance, search, category]);

  // Closest first. Restaurants without a distance (no saved coordinates
  // or no client location yet) go last.
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });
  }, [filtered]);

  if (loading) return <p>Cargando restaurantes...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
<<<<<<< HEAD
      <Header
        count={restaurants.length}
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
          <span className="count">
            {sorted.length} de {restaurants.length} negocios
          </span>
        </div>

        <div className="grid">
          {sorted.map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              distance={restaurant.distance}
              onClick={() => setSelected(restaurant)}
            />
          ))}
        </div>

        {sorted.length === 0 && (
          <div className="empty">
            <h3>Nada con ese antojo por aquí</h3>
            <p>No encontramos negocios con esa búsqueda o filtro.</p>
          </div>
        )}
      </main>
=======
      {location !== null && (
        <>
          <Header
            count={restaurants.length}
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
              <span className="count">
                {sorted.length} de {restaurants.length} negocios
              </span>
            </div>

            <div className="grid">
              {sorted.map((restaurant) => (
                <RestaurantCard
                  key={restaurant.id}
                  restaurant={restaurant}
                  distance={restaurant.distance}
                  onClick={() => setSelected(restaurant)}
                />
              ))}
            </div>

            {sorted.length === 0 && (
              <div className="empty">
                <h3>Nada con ese antojo por aquí</h3>
                <p>No encontramos negocios con esa búsqueda o filtro.</p>
              </div>
            )}
          </main>
>>>>>>> 962925d43046764c594fa670ca4bab2949830ccc

          <RestaurantDetail
            restaurant={selected}
            onClose={() => setSelected(null)}
          />
        </>
      )}

      <LocationModal
        open={showLocationModal}
        onAllow={handleAllowLocation}
      />
      <WelcomeModal open={showWelcome} onClose={() => setShowWelcome(false)} />
    </div>
  );
}
