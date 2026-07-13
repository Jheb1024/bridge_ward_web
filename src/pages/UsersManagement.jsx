import React, { useState, useEffect } from 'react';
import { User, Search } from 'lucide-react';
import { getAllUsers, updateUserRole } from '../services/usersService';

export default function UsersManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await getAllUsers();
        setUsers(data);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleRoleChange = async (email, newRole) => {
    setUpdating(true);
    try {
      await updateUserRole(email, newRole);
      setUsers(users.map(u => u.email === email ? { ...u, role: newRole } : u));
    } catch (error) {
      console.error("Error updating role:", error);
      alert("Error al actualizar el rol.");
    } finally {
      setUpdating(false);
    }
  };

  const filteredUsers = users.filter(u => u.email.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="page-animate">
      <div className="flex-split" style={{ marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <h2>Gestión de Usuarios</h2>
        <div className="search-container" style={{ margin: 0 }}>
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Buscar por correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p>Cargando usuarios...</p>
        ) : filteredUsers.length === 0 ? (
          <p>No se encontraron usuarios.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="mobile-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '1rem' }}>Correo Electrónico</th>
                  <th style={{ padding: '1rem' }}>Nivel de Acceso</th>
                  <th style={{ padding: '1rem' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.email} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td data-label="Correo" style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <User size={16} /> {user.email}
                      </div>
                    </td>
                    <td data-label="Rol Actual" style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.3rem 0.6rem', 
                        borderRadius: '1rem', 
                        fontSize: '0.85rem',
                        fontWeight: 'bold',
                        background: user.role === 'admin' ? 'var(--primary)' : user.role === 'verifier' ? 'var(--accent)' : 'var(--surface)',
                        color: user.role === 'user' ? 'var(--text)' : '#fff'
                      }}>
                        {user.role}
                      </span>
                    </td>
                    <td data-label="Cambiar Rol" style={{ padding: '1rem' }}>
                      <select 
                        value={user.role} 
                        onChange={(e) => handleRoleChange(user.email, e.target.value)}
                        disabled={updating}
                        className="search-input"
                        style={{ height: '32px', width: 'auto', paddingLeft: '0.5rem', cursor: 'pointer', minWidth: '150px' }}
                      >
                        <option value="admin">Administrador</option>
                        <option value="verifier">Verificador</option>
                        <option value="user">Usuario Básico</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
