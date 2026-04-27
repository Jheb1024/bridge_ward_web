import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import RegistrationBadge from '../components/ui/RegistrationBadge';

export default function SearchResults({ results, isSearching, onSelect }) {
  const navigate = useNavigate();

  if (isSearching) return <p className="page-animate">Buscando...</p>;
  if (results.length === 0) return <p className="page-animate">No se encontraron resultados para la búsqueda.</p>;

  return (
    <div className="page-animate">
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
              if (onSelect) onSelect();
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
