import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { ShieldCheck, Search, ArrowLeft, Clock, MapPin, User, CheckCircle, XCircle, AlertCircle, LogOut } from 'lucide-react';
import { searchPersons, getRecentVerifications, addVerification, getPersonVerifications, getPersonById, getAllVerifications, updatePersonRegistration, getPersonsByIds, getAllPersons } from './services/db';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from './firebase';

const AUTHORIZED_EMAILS = [
  'hectorcharles123@gmail.com',
  'jhebreak@gmail.com',
  'juancardenas2000@hotmail.com'
];

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  if (authLoading) return <div style={{ padding: '2rem' }}>Cargando...</div>;

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <BrowserRouter>
      <MainLayout user={user} />
    </BrowserRouter>
  );
}

function MainLayout({ user }) {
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
      if (window.location.pathname !== '/search') {
        navigate('/search');
      }
    } else if (query.length === 0) {
      setSearchResults([]);
      if (window.location.pathname === '/search') {
        navigate('/');
      }
    }
  };

  const resetSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    navigate('/');
  };

  return (
    <div className="app-container">
      <header className="header">
        <div style={{ cursor: 'pointer' }} onClick={resetSearch}>
          <div className="brand">
            <div className="brand-icon">
              <ShieldCheck size={20} />
            </div>
            <h1>Verificador</h1>
          </div>
        </div>

        <div className="nav-links">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Inicio</Link>
          <Link to="/verifications" className={`nav-link ${location.pathname === '/verifications' ? 'active' : ''}`}>Verificaciones</Link>
        </div>

        <button className="btn nav-logout" style={{ background: 'transparent', color: 'var(--text-secondary)', padding: 0 }} onClick={() => signOut(auth)} title="Cerrar sesión">
          <LogOut size={20} />
        </button>

        <div className="search-container">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Buscar persona por nombre..."
            value={searchQuery}
            onChange={handleSearch}
          />
        </div>
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/verifications" element={<AllVerifications />} />
          <Route path="/search" element={
            <SearchResults
              results={searchResults}
              isSearching={isSearching}
              onSelect={() => setSearchQuery('')}
            />
          } />
          <Route path="/person/:id" element={<PersonDetail user={user} />} />
        </Routes>
      </main>
    </div>
  );
}

function Dashboard() {
  const [verifiedPersons, setVerifiedPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const data = await getRecentVerifications();
        const personIds = Array.from(new Set(data.map(v => v.personId)));
        const personsData = await getPersonsByIds(personIds);
        const personsMap = new Map(personsData.map(p => [p.id, p]));

        // Deduplicar por personId para obtener la lista de personas únicas
        const uniquePersonsMap = new Map();

        data.forEach(ver => {
          if (!uniquePersonsMap.has(ver.personId)) {
            const currentPerson = personsMap.get(ver.personId);
            uniquePersonsMap.set(ver.personId, {
              id: ver.personId,
              fullName: ver.personName,
              lastStatus: ver.status,
              lastDate: ver.createdAt?.toDate ? ver.createdAt.toDate().toLocaleString() : 'Reciente',
              notes: ver.notes,
              verifiedBy: ver.verifiedBy,
              isRegistered: currentPerson ? currentPerson.isRegistered : false
            });
          }
        });

        setVerifiedPersons(Array.from(uniquePersonsMap.values()));
      } catch (error) {
        console.error("Error fetching recent verifications:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRecent();
  }, []);

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem' }}>Personas Verificadas Recientemente</h2>
      {loading ? (
        <p>Cargando información desde Firebase...</p>
      ) : verifiedPersons.length === 0 ? (
        <div className="card">
          <p>Aún no hay personas verificadas o faltan credenciales.</p>
        </div>
      ) : (
        <div className="dashboard-grid">
          {verifiedPersons.map(person => (
            <div
              key={person.id}
              className="card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/person/${person.id}`)}
              title="Clic para ver la ficha completa"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{person.fullName}</h3>
                {person.isRegistered && <RegistrationBadge />}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <StatusBadge status={person.lastStatus} />
              </div>
              <p style={{ fontSize: '0.8rem', marginTop: '1rem', color: 'var(--text-secondary)' }}>
                Última verificación: {person.lastDate}
                {person.verifiedBy && ` por ${person.verifiedBy}`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AllVerifications() {
  const [verifications, setVerifications] = useState([]);
  const [persons, setPersons] = useState(new Map());
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [verData, persData] = await Promise.all([
          getAllVerifications(),
          getAllPersons()
        ]);
        setVerifications(verData);
        // Guardamos las personas en un map para acceso rápido en el useEffect de filtrado
        setPersons(new Map(persData.map(p => [p.id, p])));
      } catch (error) {
        console.error("Error fetching data for all verifications:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const term = search.toLowerCase();

    const matches = verifications.filter(v =>
      !term ||
      (v.personName && v.personName.toLowerCase().includes(term)) ||
      (v.verifiedBy && v.verifiedBy.toLowerCase().includes(term)) ||
      (v.notes && v.notes.toLowerCase().includes(term))
    );

    const grouped = new Map();
    matches.forEach(ver => {
      if (!grouped.has(ver.personId)) {
        const currentPerson = persons.get(ver.personId);
        grouped.set(ver.personId, {
          id: ver.personId,
          personId: ver.personId,
          personName: ver.personName,
          lastStatus: ver.status,
          lastDate: ver.createdAt?.toDate ? ver.createdAt.toDate().toLocaleString() : 'Reciente',
          count: 1,
          isRegistered: currentPerson ? currentPerson.isRegistered : false
        });
      } else {
        grouped.get(ver.personId).count++;
      }
    });

    setFiltered(Array.from(grouped.values()));
  }, [search, verifications]);

  return (
    <div>
      <div className="flex-split" style={{ marginBottom: '1.5rem' }}>
        <h2>Todas las Verificaciones</h2>
        <div className="search-container" style={{ margin: 0 }}>
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Buscar por persona o verificador..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <p>Cargando registros...</p>
      ) : filtered.length === 0 ? (
        <div className="card">
          <p>No se encontraron verificaciones que coincidan con la búsqueda.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map(ver => (
            <div key={ver.id} className="card" onClick={() => navigate(`/person/${ver.personId}`)} style={{ cursor: 'pointer' }}>
              <div className="flex-split" style={{ marginBottom: '0.5rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{ver.personName}</h3>
                  {ver.isRegistered && <RegistrationBadge />}
                </div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Última: {ver.lastDate}
                </span>
              </div>
              <div className="flex-split" style={{ alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <StatusBadge status={ver.lastStatus} />
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary)', background: '#0ea5e920', padding: '0.3rem 0.6rem', borderRadius: '1rem' }}>
                  {ver.count} verificación(es)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SearchResults({ results, isSearching, onSelect }) {
  const navigate = useNavigate();

  if (isSearching) return <p>Buscando...</p>;
  if (results.length === 0) return <p>No se encontraron resultados para la búsqueda.</p>;

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem' }}>Resultados de Búsqueda</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {results.map(person => (
          <div key={person.id} className="card flex-split">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{person.fullName}</h3>
                {person.isRegistered && <RegistrationBadge />}
              </div>
              <p style={{ display: 'flex', alignItems: 'start', gap: '0.5rem', fontSize: '0.875rem', whiteSpace: 'pre-line' }}>
                <MapPin size={14} style={{ marginTop: '0.2rem', flexShrink: 0 }} /> {person.address.replaceAll('<br/>', '\n')}
              </p>
            </div>
            <button className="btn btn-primary" onClick={() => {
              onSelect();
              // Pasamos la persona completa en el estado para evitar re-cargas si venimos de la búsqueda
              navigate(`/person/${person.id}`, { state: { person } });
            }}>
              Verificar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PersonDetail({ user }) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [person, setPerson] = useState(location.state?.person || null);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [status, setStatus] = useState('viven');
  const [notes, setNotes] = useState('');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const isAuthorized = user && AUTHORIZED_EMAILS.includes(user.email);

  useEffect(() => {
    if (person) {
      setIsRegistered(person.isRegistered || false);
    }
  }, [person]);

  useEffect(() => {
    const loadData = async () => {
      // Si entramos directo por URL o desde el Dashboard, necesitamos los datos de la persona
      if (!person) {
        const fetchedPerson = await getPersonById(id);
        if (fetchedPerson) {
          setPerson(fetchedPerson);
        } else {
          navigate('/');
          return;
        }
      }

      const history = await getPersonVerifications(id);
      setVerifications(history);
      setLoading(false);
    };

    loadData();
  }, [id, person, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await addVerification(person.id, person.fullName, status, notes, verifiedBy);

    // Refresh history
    const history = await getPersonVerifications(person.id);
    setVerifications(history);

    setNotes('');
    setSubmitting(false);
    alert('Verificación registrada correctamente.');
    navigate('/');
  };

  const handleToggleRegistration = async () => {
    try {
      const newState = !isRegistered;
      await updatePersonRegistration(person.id, newState);
      setIsRegistered(newState);
      // Opcional: actualizar el objeto person local si es necesario, 
      // pero el estado local 'isRegistered' ya maneja la UI
    } catch (error) {
      console.error("Error updating registration:", error);
      alert("Error al actualizar el estado de registro.");
    }
  };

  if (!person) return <div style={{ padding: '2rem' }}>Cargando ficha de la persona...</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <button className="btn" style={{ background: 'var(--border)' }} onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Volver
        </button>
        <h2>Ficha de la Persona</h2>
      </div>

      <div className="person-detail-grid">

        {/* Lado Derecho o Arriba: Formulario */}
        <div className="card" style={{ height: 'fit-content' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <User size={18} /> {person.fullName}
            {isRegistered && <RegistrationBadge />}
          </h3>
          
          {isAuthorized && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              marginBottom: '1rem', 
              padding: '0.75rem', 
              background: 'var(--accent-bg)', 
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--accent-border)'
            }}>
              <input 
                type="checkbox" 
                id="reg-toggle" 
                checked={isRegistered} 
                onChange={handleToggleRegistration}
                style={{ cursor: 'pointer', width: '18px', height: '18px' }}
              />
              <label htmlFor="reg-toggle" style={{ fontSize: '0.85rem', fontWeight: '500', cursor: 'pointer', color: 'var(--accent)' }}>
                Registrado en Sistema (Solo personal autorizado)
              </label>
            </div>
          )}
          <p style={{ display: 'flex', alignItems: 'start', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
            <MapPin size={16} style={{ marginTop: '0.2rem', flexShrink: 0 }} /> {person.address.replaceAll('<br/>', '\n')}
          </p>
          <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>Edad: {person.age} años</p>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1.5rem 0' }} />

          <h3 style={{ marginBottom: '1rem' }}>Capturar Nueva Verificación</h3>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Verificador (Tu Nombre)</label>
              <input
                type="text"
                className="search-input"
                style={{ height: '38px', borderRadius: 'var(--radius-md)', padding: '0 1rem', border: '1px solid var(--border)', background: 'var(--background)' }}
                placeholder="Ej. Juan Pérez"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Situación Actual</label>
              <select
                className="search-input"
                style={{ paddingLeft: '1rem' }}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="viven">Aún Vive Ahí / Confirmado</option>
                <option value="mudaron">Se Mudó</option>
                <option value="fallecieron">Falleció</option>
                <option value="desconocido">No lo conocen / No encontrado</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Notas (Opcional)</label>
              <textarea
                className="search-input"
                style={{ paddingLeft: '1rem', borderRadius: 'var(--radius-md)', minHeight: '80px', resize: 'vertical' }}
                placeholder="Ej. El vecino confirmó que sigue viviendo ahí..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              ></textarea>
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Guardando...' : 'Guardar Verificación'}
            </button>
          </form>
        </div>

        {/* Lado Izquierdo o Abajo: Historial */}
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Clock size={18} /> Historial de Verificaciones
          </h3>
          {loading ? (
            <p>Cargando historial...</p>
          ) : verifications.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No hay verificaciones previas registradas.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {verifications.map(ver => (
                <div key={ver.id} className="card" style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <StatusBadge status={ver.status} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {ver.createdAt?.toDate ? ver.createdAt.toDate().toLocaleDateString() : 'Reciente'}
                    </span>
                  </div>
                  {ver.notes && <p style={{ fontSize: '0.875rem' }}>"{ver.notes}"</p>}
                  {ver.verifiedBy && (
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                      Verificado por: {ver.verifiedBy}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

function RegistrationBadge() {
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.25rem',
      padding: '0.15rem 0.5rem',
      borderRadius: 'var(--radius-full)',
      background: '#0ea5e920',
      color: '#0ea5e9',
      fontSize: '0.7rem',
      fontWeight: 'bold',
      border: '1px solid #0ea5e940'
    }}>
      <ShieldCheck size={12} /> SISTEMA
    </span>
  );
}

function StatusBadge({ status }) {
  const getProps = () => {
    switch (status) {
      case 'viven': return { icon: <CheckCircle size={14} />, color: 'var(--success)', text: 'Aún Vive' };
      case 'fallecieron': return { icon: <XCircle size={14} />, color: 'var(--danger)', text: 'Falleció' };
      case 'mudaron': return { icon: <AlertCircle size={14} />, color: 'var(--warning)', text: 'Se Mudó' };
      default: return { icon: <AlertCircle size={14} />, color: 'var(--text-secondary)', text: 'Desconocido' };
    }
  };

  const props = getProps();

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.25rem',
      padding: '0.25rem 0.5rem',
      borderRadius: 'var(--radius-full)',
      background: `${props.color}20`,
      color: props.color,
      fontSize: '0.75rem',
      fontWeight: '600'
    }}>
      {props.icon} {props.text}
    </span>
  );
}

function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('lucas154');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Debes habilitar el proveedor de Correo/Contraseña en la consola de Firebase.');
      } else {
        setError('Error: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'var(--bg-color)', padding: '2rem' }}>
      <div className="card" style={{ maxWidth: '400px', width: '100%' }}>
        <div className="brand" style={{ justifyContent: 'center', marginBottom: '2rem' }}>
          <div className="brand-icon">
            <ShieldCheck size={24} />
          </div>
          <h1>Verificador</h1>
        </div>

        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          {isLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}
        </h2>

        {error && (
          <div style={{ background: 'var(--danger)', color: 'white', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Correo Electrónico</label>
            <input
              type="email"
              className="search-input"
              style={{ width: '100%', borderRadius: 'var(--radius-md)', padding: '0.5rem 1rem' }}
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Contraseña</label>
            <input
              type="password"
              className="search-input"
              style={{ width: '100%', borderRadius: 'var(--radius-md)', padding: '0.5rem 1rem' }}
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', padding: '0.75rem', width: '100%' }} disabled={loading}>
            {loading ? 'Procesando...' : (isLogin ? 'Ingresar' : 'Registrar')}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem' }}>
          {isLogin ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
          <span style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: '500' }} onClick={() => { setIsLogin(!isLogin); setError(''); }}>
            {isLogin ? 'Créala aquí' : 'Inicia Sesión'}
          </span>
        </p>
      </div>
    </div>
  );
}
