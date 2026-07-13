import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, MapPin, Clock } from 'lucide-react';
import { getPersonById, updatePersonRegistration } from '../services/personsService';
import { getPersonVerifications, addVerification } from '../services/verificationsService';
import RegistrationBadge from '../components/ui/RegistrationBadge';
import StatusBadge from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function PersonDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { userRole } = useAuth();

  const [person, setPerson] = useState(location.state?.person || null);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [status, setStatus] = useState('viven');
  const [notes, setNotes] = useState('');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    if (person) {
      setIsRegistered(person.isRegistered || false);
    }
  }, [person]);

  useEffect(() => {
    const loadData = async () => {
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
    } catch (error) {
      console.error("Error updating registration:", error);
      alert("Error al actualizar el estado de registro.");
    }
  };

  if (!person) return <div style={{ padding: '2rem' }}>Cargando ficha de la persona...</div>;

  return (
    <div className="page-animate">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <button className="btn" style={{ background: 'var(--border)' }} onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Volver
        </button>
        <h2>Ficha de la Persona</h2>
      </div>

      <div className="person-detail-grid">
        <div className="card" style={{ height: 'fit-content' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <User size={18} /> {person.fullName}
            {isRegistered && <RegistrationBadge />}
          </h3>
          
          {userRole === 'admin' && (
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
              <label className="form-label">Verificador (Tu Nombre)</label>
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
              <label className="form-label">Situación Actual</label>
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
              <label className="form-label">Notas (Opcional)</label>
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
