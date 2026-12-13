import { Navigate, Route, Routes, NavLink } from 'react-router-dom'
import { Compass, Ticket, LogOut, LayoutDashboard } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import EventsPage from './pages/EventsPage'
import AdminPage from './pages/AdminPage'
import BookingsPage from './pages/BookingsPage'

export default function App() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return <div className="loading-screen">InLine.</div>
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    )
  }

  return (
    <>
      <header className="site-header">
        <NavLink to="/" className="brand-logo">
          InLine<span>.</span>
        </NavLink>

        <nav className="site-nav">
          <NavLink to="/" end>
            <Compass size={17} /> Explore
          </NavLink>

          <NavLink to="/bookings">
            <Ticket size={17} /> My bookings
          </NavLink>

          {user.role === 'admin' && (
            <NavLink to="/admin">
              <LayoutDashboard size={17} /> Manage
            </NavLink>
          )}
        </nav>

        <div className="account-actions">
          <div className="avatar">
            {user.email[0].toUpperCase()}
          </div>
          <button aria-label="Sign out" onClick={logout}>
            <LogOut size={19} />
          </button>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<EventsPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/admin" element={
          user.role === 'admin'
            ? <AdminPage />
            : <Navigate to="/" replace />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <footer className="site-footer">
        <strong>InLine.</strong>
        <span>Made for experiences.</span>
        <span>2026</span>
      </footer>
    </>
  )
}


