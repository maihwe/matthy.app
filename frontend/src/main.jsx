import { LayoutGrid, LogOut } from 'lucide-react';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { createSession } from './api';
import { Brand } from './components';
import { Group, Groups } from './Groups';
import SignIn from './SignIn';
import '@fontsource-variable/dm-sans';
import './styles.css';

function Workspace({ session, onSignedOut }) {
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const user = session.user;
  const initials = user.full_name.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('');

  async function logout() {
    setSigningOut(true);
    setError('');
    try {
      await session.logout();
      onSignedOut();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link className="sidebar-brand" to="/" aria-label="IHWEZA home"><Brand /></Link>
        <nav aria-label="Main navigation">
          <Link className="nav-link" to="/"><LayoutGrid size={19} aria-hidden="true" /> My Groups</Link>
        </nav>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <div className="account"><span className="avatar" aria-hidden="true">{initials}</span>{user.full_name}</div>
          <button className="button secondary sign-out" type="button" onClick={logout} disabled={signingOut}>
            <LogOut size={17} aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </header>
        <main className="content" id="main-content" tabIndex={-1}>
          {error && <p className="notice error" role="alert">{error}</p>}
          <Routes>
            <Route index element={<Groups request={session.request} />} />
            <Route path="groups/:groupId" element={<Group request={session.request} user={user} />} />
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Dashboard() {
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  function signIn(pair) {
    setSession(createSession(pair, () => {
      setNotice('Your session ended. Sign in again to continue.');
      setSession(null);
    }));
  }

  function signOut() {
    setSession(null);
    setNotice('');
    navigate('/', { replace: true });
  }

  return session
    ? <Workspace session={session} onSignedOut={signOut} />
    : <SignIn onSignedIn={signIn} notice={notice} />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename="/app"><Dashboard /></BrowserRouter>
  </StrictMode>,
);
