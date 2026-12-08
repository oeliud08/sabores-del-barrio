// Dashboard: shown after login. If the owner has no restaurant yet,
// show RestaurantForm to create it (with location). If they have one,
// show the same form to edit it, plus the menu list.
import { useEffect, useState } from "react";
import { getMyRestaurant, getMyMenu, logout } from "../services/api";
import RestaurantForm from "../components/RestaurantForm";
import "./Dashboard.css";
import MenuEditor from "../components/MenuEditor";

export default function Dashboard({ onLogout }) {
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [status, setStatus] = useState("Cargando tu restaurante...");

  function loadMenu() {
    getMyMenu()
      .then(setMenu)
      .catch(() => setMenu([]));
  }

  useEffect(() => {
    getMyRestaurant()
      .then((data) => {
        setRestaurant(data);
        setStatus("");
        loadMenu();
      })
      .catch(() => {
        // 404 means the owner has no restaurant yet; that is expected.
        setRestaurant(null);
        setStatus("");
      });
  }, []);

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
          <div className="brand-name">Sabores del Barrio</div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right"></i> Salir
        </button>
      </div>

      <main className="panel-main">
        <h1>{restaurant ? restaurant.name : "Crear mi tienda"}</h1>
        {restaurant && (
          <p className="sub">
            {restaurant.is_open ? "Abierta ahora" : "Cerrada / desconectada"} ·{" "}
            {restaurant.location_label || "Sin ubicación fijada"}
          </p>
        )}
        {status && <p>{status}</p>}

        <div className="panel-grid">
          <section className="card">
            <h2>Mi menú</h2>
            {restaurant ? (
              <MenuEditor menu={menu} onChanged={loadMenu} />
            ) : (
              <p>Primero crea tu tienda para poder agregar platillos.</p>
            )}
          </section>

          <section className="card">
            <h2>Mi menú</h2>
            {menu.length === 0 ? (
              <p>
                Aún no tienes platillos. El editor de menú es el siguiente paso.
              </p>
            ) : (
              <ul>
                {menu.map((item) => (
                  <li key={item.id}>
                    {item.name} — ${item.price}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
