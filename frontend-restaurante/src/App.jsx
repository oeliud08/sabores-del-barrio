import { useEffect, useState } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { isLoggedIn, verifyEmail } from './services/api';

export default function App() {
  const [view, setView] = useState(isLoggedIn() ? 'dashboard' : 'login');
  const [notice, setNotice] = useState('');
  const [resetToken, setResetToken] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reset = params.get('reset_token');
    if (reset) {
      window.history.replaceState({}, '', window.location.pathname);
      setView('login');
      setResetToken(reset);
      return;
    }
    const token = params.get('verify_token');
    if (!token) return;
    // Clean the token out of the address bar right away.
    window.history.replaceState({}, '', window.location.pathname);
    setView('login');
    setNotice('Confirmando tu correo...');
    verifyEmail(token)
      .then((data) => setNotice(data.message))
      .catch((err) => setNotice(err.message));
  }, []);

  if (view === 'dashboard') {
    return <Dashboard onLogout={() => setView('login')} />;
  }
  return (
    <Login
      notice={notice}
      resetToken={resetToken}
      onResetDone={() => setResetToken('')}
      onSuccess={() => setView('dashboard')}
    />
  );
}