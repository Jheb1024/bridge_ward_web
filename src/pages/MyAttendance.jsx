import React, { useState, useEffect } from 'react';
import { Search, CheckCircle, CheckSquare, XCircle, Megaphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUserLinkedPersons, checkTodayAttendance, linkPersonToUser, unlinkPersonFromUser, registerAttendance } from '../services/attendanceService';
import { getPersonsByIds, searchPersons } from '../services/personsService';

export default function MyAttendance() {
  const { user } = useAuth();
  const [linkedPersons, setLinkedPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [registering, setRegistering] = useState({});
  const [attendedToday, setAttendedToday] = useState(new Set());
  const [showLinkModal, setShowLinkModal] = useState(false);

  const todayStr = new Date().toLocaleDateString('en-CA');

  useEffect(() => {
    if (user?.uid) {
      loadLinkedPersons();
    }
  }, [user?.uid]);

  const loadLinkedPersons = async () => {
    setLoading(true);
    try {
      const ids = await getUserLinkedPersons(user.uid);
      if (ids.length > 0) {
        const personsData = await getPersonsByIds(ids);
        setLinkedPersons(personsData);

        const attended = await checkTodayAttendance(ids, todayStr);
        setAttendedToday(attended);
      } else {
        setLinkedPersons([]);
      }
    } catch (err) {
      console.error("Error loading linked persons:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.length > 2) {
      setIsSearching(true);
      const results = await searchPersons(query);
      setSearchResults(results);
      setIsSearching(false);
    } else {
      setSearchResults([]);
    }
  };

  const handleLinkPerson = async (person) => {
    await linkPersonToUser(user.uid, person.id);
    setSearchQuery('');
    setSearchResults([]);
    setShowLinkModal(false);
    loadLinkedPersons();
  };

  const handleUnlink = async (personId) => {
    if (window.confirm("¿Seguro que deseas quitar a esta persona de tu lista?")) {
      await unlinkPersonFromUser(user.uid, personId);
      loadLinkedPersons();
    }
  };

  const handleRegisterAttendance = async (person) => {
    setRegistering(prev => ({ ...prev, [person.id]: true }));
    try {
      await registerAttendance(user.uid, person.id, person.fullName, todayStr);
      setAttendedToday(prev => {
        const next = new Set(prev);
        next.add(person.id);
        return next;
      });
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error al registrar asistencia.');
    }
    setRegistering(prev => ({ ...prev, [person.id]: false }));
  };

  if (loading) return <div className="page-animate" style={{ padding: '2rem' }}>Cargando tus datos...</div>;

  return (
    <div className="page-animate">

      {/* Banner de Anuncios / Mensajes */}
      <div className="card" style={{ marginBottom: '2rem', background: 'var(--primary-light)', border: '1px solid var(--primary)', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <Megaphone size={24} style={{ color: 'var(--primary)' }} />
        <div>
          <h3 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.1rem' }}>¡Bienvenido(a)!</h3>
          <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
            Registra tu asistencia exclusivamente del <b>Barrio Las Puentes</b>.<br />Cualquier duda favor de contactar a: John Gómez o Héctor Carlos Briones.
          </p>
        </div>
      </div>

      <h2 style={{ marginBottom: '1.5rem' }}>Mi Asistencia</h2>

      {linkedPersons.length === 0 ? (
        <div className="card">
          <h3>¡Bienvenido!</h3>
          <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
            Parece que es tu primera vez aquí. Por favor, busca tu nombre para registrar tu asistencia.
          </p>
          <div className="search-container" style={{ margin: '0' }}>
            <Search className="search-icon" size={18} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar mi nombre..."
              value={searchQuery}
              onChange={handleSearch}
              style={{ width: '100%' }}
            />
          </div>

          {isSearching && <p style={{ marginTop: '1rem' }}>Buscando...</p>}

          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {searchResults.map(p => (
              <div key={p.id} className="flex-split card" style={{ padding: '0.75rem' }}>
                <span>{p.fullName}</span>
                <button className="btn btn-primary" onClick={() => handleLinkPerson(p)}>Soy yo / Vincular</button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="dashboard-grid">
            {linkedPersons.map(person => {
              const hasAttended = attendedToday.has(person.id);
              return (
                <div key={person.id} className={`card ${hasAttended ? 'attendance-success' : ''}`} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{person.fullName}</h3>
                  <button
                    className="btn btn-primary btn-attendance"
                    onClick={() => handleRegisterAttendance(person)}
                    disabled={registering[person.id] || hasAttended}
                    style={{
                      background: hasAttended ? 'var(--success)' : '',
                      opacity: hasAttended ? 0.9 : 1
                    }}
                  >
                    {hasAttended ? <CheckCircle size={18} /> : <CheckSquare size={18} />}
                    {hasAttended ? 'Asistencia registrada hoy' : (registering[person.id] ? 'Registrando...' : 'Asistí a la clase')}
                  </button>
                  <button
                    className="btn btn-danger-link"
                    onClick={() => handleUnlink(person.id)}
                  >
                    <XCircle size={14} /> Quitar de mi lista
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <hr className="divider" />

      <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}>
        <button
          className="btn btn-primary"
          onClick={() => {
            setSearchQuery('');
            setSearchResults([]);
            setShowLinkModal(true);
          }}
          style={{ width: '100%', maxWidth: '300px', padding: '0.8rem' }}
        >
          + Vincular a otra persona
        </button>
      </div>

      {/* Modal para vincular a otra persona */}
      {showLinkModal && (
        <div className="modal-overlay" onClick={() => setShowLinkModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLinkModal(false)}>
              <XCircle size={24} />
            </button>
            <h3 style={{ marginBottom: '1rem' }}>Vincular a otra persona</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Busca el nombre de un familiar o amigo para registrar su asistencia.
            </p>
            <div className="search-container" style={{ margin: '0', maxWidth: '100%' }}>
              <Search className="search-icon" size={18} />
              <input
                type="text"
                className="search-input"
                placeholder="Buscar nombre..."
                value={searchQuery}
                onChange={handleSearch}
                autoFocus
              />
            </div>

            {isSearching && <p style={{ marginTop: '1rem' }}>Buscando...</p>}

            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {searchResults.map(p => (
                <div key={p.id} className="flex-split card" style={{ padding: '0.75rem' }}>
                  <span style={{ fontSize: '0.9rem' }}>{p.fullName}</span>
                  <button className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => handleLinkPerson(p)}>
                    Vincular
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
