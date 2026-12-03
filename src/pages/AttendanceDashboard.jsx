import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle, XCircle, Search } from 'lucide-react';
import { getAttendancesByDate } from '../services/attendanceService';
import { getAllPersons } from '../services/personsService';

export default function AttendanceDashboard() {
  const [attendances, setAttendances] = useState([]);
  const [persons, setPersons] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [attData, persData] = await Promise.all([
          getAttendancesByDate(selectedDate),
          getAllPersons()
        ]);
        
        const personsMap = new Map(persData.map(p => [p.id, p]));
        
        setAttendances(attData);
        setPersons(personsMap);
      } catch (error) {
        console.error("Error fetching attendance data:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [selectedDate]);

  const groupedData = useMemo(() => {
    const grouped = new Map();
        
    // Initialize all persons as NO ATTENDANCE
    persons.forEach(p => {
      grouped.set(p.id, {
        personId: p.id,
        personName: p.fullName,
        attendances: [],
        hasAttended: false
      });
    });
    
    // Populate attendances
    attendances.forEach(att => {
      if (grouped.has(att.personId)) {
        const data = grouped.get(att.personId);
        data.attendances.push(att);
        data.hasAttended = true;
      } else {
         grouped.set(att.personId, {
           personId: att.personId,
           personName: att.personName,
           attendances: [att],
           hasAttended: true
         });
      }
    });
    
    return Array.from(grouped.values()).sort((a, b) => {
      if (a.hasAttended && !b.hasAttended) return -1;
      if (!a.hasAttended && b.hasAttended) return 1;
      return a.personName.localeCompare(b.personName);
    });
  }, [persons, attendances]);

  const attendedCount = groupedData.filter(d => d.hasAttended).length;
  const missedCount = groupedData.filter(d => !d.hasAttended).length;

  const filteredData = groupedData.filter(d => 
    d.personName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-animate">
      <div className="flex-split" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 style={{ margin: 0 }}>Dashboard de Asistencias</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
          <div className="search-container" style={{ margin: 0, flex: 1, minWidth: '200px', maxWidth: '300px' }}>
            <Search className="search-icon" size={18} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar persona..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>Fecha:</label>
            <input 
              type="date" 
              className="search-input" 
              style={{ margin: 0, padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', width: 'auto' }}
              value={selectedDate} 
              onChange={e => setSelectedDate(e.target.value)} 
            />
          </div>
        </div>
      </div>
      
      {loading ? (
        <p style={{ padding: '2rem' }}>Cargando Dashboard...</p>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <div className="card dashboard-stat-card stat-success">
              <h3 className="stat-number">{attendedCount}</h3>
              <p className="stat-label">Asistieron</p>
            </div>
            <div className="card dashboard-stat-card stat-danger">
              <h3 className="stat-number">{missedCount}</h3>
              <p className="stat-label">Faltaron</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredData.map(data => (
              <div key={data.personId} className={`flex-split card ${data.hasAttended ? 'border-left-success' : 'border-left-danger'}`} style={{ padding: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>{data.personName}</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {data.hasAttended 
                      ? `Asistió el ${selectedDate}` 
                      : 'No asistió en esta fecha'}
                  </p>
                </div>
                <div>
                  {data.hasAttended ? (
                    <span className="badge-inline badge-success">
                      <CheckCircle size={16} /> Asistió
                    </span>
                  ) : (
                    <span className="badge-inline badge-danger">
                      <XCircle size={16} /> Falta
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
