// App root: no router library yet, the view is plain state.
// login -> register -> dashboard, based on the saved token.
import { useState } from 'react';
import { isLoggedIn } from './services/api';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [view, setView] = useState(isLoggedIn() ? 'dashboard' : 'login');

  if (view === 'dashboard') {
    return <Dashboard onLogout={() => setView('login')} />;
  }

  if (view === 'register') {
    return (
      <Register
        onSuccess={() => setView('dashboard')}
        onGoLogin={() => setView('login')}
      />
    );
  }

  return (
    <Login
      onSuccess={() => setView('dashboard')}
      onGoRegister={() => setView('register')}
    />
  );
}