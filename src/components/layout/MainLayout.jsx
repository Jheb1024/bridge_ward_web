import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Routes, Route, Navigate } from 'react-router-dom';
import { ShieldCheck, Search, LogOut } from 'lucide-react';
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

export default function MainLayout() {
  const { isAuthorized, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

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
        navigate('/');
      }
    }
  };

  const resetSearch = () => {
    if (isAuthorized) {
      setSearchQuery('');
      setSearchResults([]);
      navigate('/');
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <div style={{ cursor: isAuthorized ? 'pointer' : 'default' }} onClick={resetSearch}>
          <div className="brand">
            <div className="brand-icon">
              <ShieldCheck size={20} />
            </div>
            <h1>Verificador</h1>
          </div>
        </div>

        <div className="nav-links">
          {isAuthorized && (
            <>
              <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Inicio</Link>
              <Link to="/verifications" className={`nav-link ${location.pathname === '/verifications' ? 'active' : ''}`}>Verificaciones</Link>
              <Link to="/attendance-dashboard" className={`nav-link ${location.pathname === '/attendance-dashboard' ? 'active' : ''}`}>Dashboard Asistencias</Link>
            </>
          )}
          <Link to="/attendance" className={`nav-link ${location.pathname === '/attendance' ? 'active' : ''}`}>Mi Asistencia</Link>
        </div>

        <button className="btn nav-logout" onClick={() => signOut(auth)} title="Cerrar sesión">
          <LogOut size={20} />
        </button>

        {isAuthorized && (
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
          {isAuthorized ? (
            <>
              <Route path="/" element={<Dashboard />} />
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
          ) : (
            <>
              <Route path="*" element={<Navigate to="/attendance" replace />} />
            </>
          )}
          <Route path="/attendance" element={<MyAttendance />} />
        </Routes>
      </main>
    </div>
  );
}
