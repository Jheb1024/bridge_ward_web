import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecentVerifications } from '../services/verificationsService';
import { getPersonsByIds } from '../services/personsService';
import RegistrationBadge from '../components/ui/RegistrationBadge';
import StatusBadge from '../components/ui/StatusBadge';

export default function Dashboard() {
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
    <div className="page-animate">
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
              className="card interactive-card"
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
