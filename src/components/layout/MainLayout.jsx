import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Routes, Route, Navigate } from 'react-router-dom';
import { ShieldCheck, Search, LogOut, Menu, X } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import { searchPersons } from '../../services/personsService';
import { useAuth } from '../../context/AuthContext';

// Pages
import Dashboard from '../../pages/Dashboard';
import AllVerifications from '../../pages/AllVerifications';
import AttendanceDashboard from '../../pages/AttendanceDashboard';
import SearchResults from '../../pages/SearchResults';
import PersonDetail from '../../pages/PersonDetail';
import MyAttendance from '../../pages/MyAttendance';
import UsersManagement from '../../pages/UsersManagement';

export default function MainLayout() {
  const { userRole, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Close menu on route change
  React.useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.length > 2) {
      setIsSearching(true);
      const results = await searchPersons(query);
      setSearchResults(results);
      setIsSearching(false);
      if (location.pathname !== '/search') {
        navigate('/search');
      }
    } else if (query.length === 0) {
      setSearchResults([]);
      if (location.pathname === '/search') {
        navigate(userRole === 'verifier' ? '/verifications' : '/');
      }
    }
  };

  const resetSearch = () => {
    if (userRole === 'admin' || userRole === 'verifier') {
      setSearchQuery('');
      setSearchResults([]);
      navigate(userRole === 'verifier' ? '/verifications' : '/');
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <div style={{ cursor: (userRole === 'admin' || userRole === 'verifier') ? 'pointer' : 'default' }} onClick={resetSearch}>
          <div className="brand">
            <div className="brand-icon">
              <ShieldCheck size={20} />
            </div>
            <h1>Verificador</h1>
          </div>
        </div>

        <div className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
          {(userRole === 'admin' || userRole === 'verifier') && (
            <>
              <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Inicio</Link>
              {userRole === 'admin' && (
                <Link to="/users" className={`nav-link ${location.pathname === '/users' ? 'active' : ''}`}>Usuarios</Link>
              )}
              <Link to="/verifications" className={`nav-link ${location.pathname === '/verifications' ? 'active' : ''}`}>Verificaciones</Link>
              <Link to="/attendance-dashboard" className={`nav-link ${location.pathname === '/attendance-dashboard' ? 'active' : ''}`}>Dashboard Asistencias</Link>
            </>
          )}
          <Link to="/attendance" className={`nav-link ${location.pathname === '/attendance' ? 'active' : ''}`}>Mi Asistencia</Link>
          <button className="btn nav-logout mobile-hidden" onClick={() => signOut(auth)} title="Cerrar sesión">
            <LogOut size={20} />
          </button>
          
          {/* Mobile logout button inside menu */}
          <button className="btn desktop-hidden" style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border)' }} onClick={() => signOut(auth)}>
            <LogOut size={20} /> Cerrar Sesión
          </button>
        </div>

        <button className="hamburger-btn desktop-hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {(userRole === 'admin' || userRole === 'verifier') && 
         (location.pathname === '/' || location.pathname === '/verifications' || location.pathname === '/search') && (
          <div className="search-container">
            <Search className="search-icon" size={18} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar persona..."
              value={searchQuery}
              onChange={handleSearch}
            />
          </div>
        )}
      </header>

      <main className="main-content">
        <Routes>
          {(userRole === 'admin' || userRole === 'verifier') && (
            <Route path="/" element={<Dashboard />} />
          )}
          {userRole === 'admin' && (
            <Route path="/users" element={<UsersManagement />} />
          )}
          
          {(userRole === 'admin' || userRole === 'verifier') && (
            <>
              <Route path="/verifications" element={<AllVerifications />} />
              <Route path="/attendance-dashboard" element={<AttendanceDashboard />} />
              <Route path="/search" element={
                <SearchResults
                  results={searchResults}
                  isSearching={isSearching}
                  onSelect={() => setSearchQuery('')}
                />
              } />
              <Route path="/person/:id" element={<PersonDetail />} />
            </>
          )}

          <Route path="/attendance" element={<MyAttendance />} />

          <Route path="*" element={
            <Navigate to={
              (userRole === 'admin' || userRole === 'verifier') ? '/' :
              '/attendance'
            } replace />
          } />
        </Routes>
      </main>
    </div>
  );
}
