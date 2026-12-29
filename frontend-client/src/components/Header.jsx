import { useEffect, useState } from "react";
import SearchBar from "./SearchBar";
import "./Header.css";
import saboresLogo from "../assets/sabores-logo.svg";

// Header component: green hero with brand, count, join link, theme toggle and search.
// Props: count, search, onSearchChange, locationLabel, isLocated, onRequestLocation.
export default function Header({
  count,
  search,
  onSearchChange,
  locationLabel,
  isLocated,
  onRequestLocation,
}) {
  // Theme state: 'light', 'dark', or null (follow the system).
  const [theme, setTheme] = useState(() => localStorage.getItem("theme"));

  useEffect(() => {
    if (theme) {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("theme", theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
      localStorage.removeItem("theme");
    }
  }, [theme]);

  return (
    <header className="hero">
      <div className="wrap">
        <div className="hero-top">
          <div className="brand">
            <img
              className="brand-logo"
              src={saboresLogo}
              alt="Sabores del Barrio"
            />
            <div>
              <p className="brand-meta">
                <button
                  type="button"
                  className="brand-location"
                  onClick={onRequestLocation}
                >
                  <i className="bi bi-geo-alt-fill"></i>
                  {isLocated && <span className="live-dot" />}
                  {locationLabel}
                </button>
                <span className="brand-meta-suffix"> · Pedidos por WhatsApp</span>
              </p>
            </div>
          </div>
          <div className="hero-actions">
            {/* Active locales count: kept for desktop; hidden on mobile for now. */}
            <span className="locales-pill">
              <strong>{count}</strong>{" "}
              {count === 1 ? "local abierto cerca" : "locales abiertos cerca"}
            </span>
            <a className="btn-join"   href={import.meta.env.VITE_RESTAURANTE_URL || "http://localhost:5174/"}>
              Sumar mi negocio
            </a>
            <button
              type="button"
              className="btn-theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Cambiar entre modo claro y oscuro"
            >
              {theme === "dark" ? (
                <>
                  <i className="bi bi-sun-fill"></i>{" "}
                  <span className="btn-theme-label">Claro</span>
                </>
              ) : (
                <>
                  <i className="bi bi-moon-fill"></i>{" "}
                  <span className="btn-theme-label">Oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>
        <p className="hero-tag">
          <span className="dot" />
          Pedidos directos sin comisiones · Apoya el comercio local
        </p>
        <SearchBar value={search} onChange={onSearchChange} />
      </div>
    </header>
  );
}
