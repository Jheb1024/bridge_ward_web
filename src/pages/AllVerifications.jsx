import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getAllVerifications } from '../services/verificationsService';
import { getAllPersons } from '../services/personsService';
import RegistrationBadge from '../components/ui/RegistrationBadge';
import StatusBadge from '../components/ui/StatusBadge';

// Cache in module scope to preserve state on unmount
let savedSearch = '';
let savedFilterTab = 'all';
let savedScrollPos = 0;

export default function AllVerifications() {
  const [verifications, setVerifications] = useState([]);
  const [persons, setPersons] = useState(new Map());
  const [filtered, setFiltered] = useState([]);

  // State for preserving context
  const [search, setSearch] = useState(savedSearch);
  const [filterTab, setFilterTab] = useState(savedFilterTab); // 'all', 'alive', 'registered'
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [verData, persData] = await Promise.all([
          getAllVerifications(), // Utilizes cache if available
          getAllPersons()
        ]);
        setVerifications(verData);
        setPersons(new Map(persData.map(p => [p.id, p])));
      } catch (error) {
        console.error("Error fetching data for all verifications:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Update saved state whenever filters change
  useEffect(() => {
    savedSearch = search;
    savedFilterTab = filterTab;
  }, [search, filterTab]);

  // Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      savedScrollPos = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Restore scroll position when list populates
  useEffect(() => {
    if (!loading && filtered.length > 0) {
      setTimeout(() => {
        window.scrollTo(0, savedScrollPos);
      }, 50);
    }
  }, [loading, filtered.length]);

  useEffect(() => {
    const term = search.toLowerCase();

    // First group all verifications
    const grouped = new Map();
    verifications.forEach(ver => {
      if (!grouped.has(ver.personId)) {
        const currentPerson = persons.get(ver.personId);
        grouped.set(ver.personId, {
          id: ver.personId,
          personId: ver.personId,
          personName: ver.personName,
          lastStatus: ver.status,
          lastDate: ver.createdAt?.toDate ? ver.createdAt.toDate().toLocaleString() : 'Reciente',
          count: 1,
          isRegistered: currentPerson ? currentPerson.isRegistered : false,
          notes: ver.notes,
          verifiedBy: ver.verifiedBy
        });
      } else {
        grouped.get(ver.personId).count++;
      }
    });

    let groupedArray = Array.from(grouped.values());

    // Apply text search
    if (term) {
      groupedArray = groupedArray.filter(v =>
        (v.personName && v.personName.toLowerCase().includes(term)) ||
        (v.verifiedBy && v.verifiedBy.toLowerCase().includes(term)) ||
        (v.notes && v.notes.toLowerCase().includes(term))
      );
    }

    // Apply tab filters
    if (filterTab === 'unregistered') {
      groupedArray = groupedArray.filter(v => v.isRegistered === false);
    } else if (filterTab === 'registered') {
      groupedArray = groupedArray.filter(v => v.isRegistered === true);
    }

    setFiltered(groupedArray);
  }, [search, filterTab, verifications, persons]);

  return (
    <div className="page-animate">
      <div className="flex-split" style={{ marginBottom: '1.5rem', flexWrap: 'wrap' }}>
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

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          className={`btn ${filterTab === 'all' ? 'btn-primary' : ''}`}
          style={filterTab !== 'all' ? { background: 'var(--surface)', border: '1px solid var(--border)' } : {}}
          onClick={() => setFilterTab('all')}
        >
          Todos
        </button>
        <button
          className={`btn ${filterTab === 'unregistered' ? 'btn-primary' : ''}`}
          style={filterTab !== 'unregistered' ? { background: 'var(--surface)', border: '1px solid var(--border)' } : {}}
          onClick={() => setFilterTab('unregistered')}
        >
          No Actualizados en Sistema
        </button>
        <button
          className={`btn ${filterTab === 'registered' ? 'btn-primary' : ''}`}
          style={filterTab !== 'registered' ? { background: 'var(--surface)', border: '1px solid var(--border)' } : {}}
          onClick={() => setFilterTab('registered')}
        >
          Actualizados en Sistema
        </button>
      </div>

      {loading ? (
        <p>Cargando registros...</p>
      ) : filtered.length === 0 ? (
        <div className="card">
          <p>No se encontraron verificaciones que coincidan con la búsqueda o filtro.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map(ver => (
            <div key={ver.id} className="card interactive-card" onClick={() => navigate(`/person/${ver.personId}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{ver.personName}</h3>
                  {ver.isRegistered && <RegistrationBadge />}
                </div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Última: {ver.lastDate}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <StatusBadge status={ver.lastStatus} />
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary)', background: 'var(--accent-bg)', padding: '0.3rem 0.6rem', borderRadius: '1rem' }}>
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
