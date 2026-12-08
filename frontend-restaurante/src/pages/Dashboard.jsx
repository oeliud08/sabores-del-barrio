// Dashboard: shown after login. For now it only confirms the session
// and loads the owner's restaurant; RestaurantForm and MenuEditor come next.
import { useEffect, useState } from 'react';
import { getMyRestaurant, logout } from '../services/api';

export default function Dashboard({ onLogout }) {
  const [restaurant, setRestaurant] = useState(null);
  const [status, setStatus] = useState('Cargando tu restaurante...');

  useEffect(() => {
    getMyRestaurant()
      .then((data) => {
        setRestaurant(data);
        setStatus('');
      })
      .catch((err) => {
        // 404 means the owner has no restaurant yet; that is expected.
        setStatus('Aún no tienes un restaurante dado de alta.');
      });
  }, []);

  function handleLogout() {
    logout();
    onLogout();
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Mi restaurante</h1>
        {restaurant ? (
          <p>{restaurant.name}</p>
        ) : (
          <p>{status}</p>
        )}
        <button type="button" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right"></i> Salir
        </button>
      </div>
    </div>
  );
}