import { useState } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { isLoggedIn } from './services/api';

export default function App() {
  const [view, setView] = useState(isLoggedIn() ? 'dashboard' : 'login');

  if (view === 'dashboard') {
    return <Dashboard onLogout={() => setView('login')} />;
  }
  return <Login onSuccess={() => setView('dashboard')} />;
}