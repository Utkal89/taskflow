import React, { useEffect, useState } from 'react';
import { usersAPI } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { format, parseISO } from 'date-fns';

function getInitials(name) {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function AdminUsers() {
  const { user } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    usersAPI.list().then(res => setUsers(res.data.users)).finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, role) => {
    await usersAPI.updateRole(userId, role);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u));
    toast.success('Role updated');
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Delete this user?')) return;
    await usersAPI.delete(userId);
    setUsers(prev => prev.filter(u => u.id !== userId));
    toast.success('User deleted');
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="page loading"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">User Management</div>
          <div className="page-subtitle">{users.length} registered users</div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input">
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search users..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr><th>User</th><th>Email</th><th>Role</th><th>Projects</th><th>Tasks</th><th>Joined</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar" style={{ background: u.avatar_color }}>{getInitials(u.name)}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                      {u.id === user.id && <span style={{ fontSize: 10, color: 'var(--accent-2)' }}>You</span>}
                    </div>
                  </div>
                </td>
                <td style={{ fontSize: 13, color: 'var(--text-2)' }}>{u.email}</td>
                <td>
                  {u.id === user.id ? (
                    <span className={`badge badge-${u.role}`}>{u.role}</span>
                  ) : (
                    <select className="form-select" style={{ padding: '4px 8px', fontSize: 12, width: 'auto' }}
                      value={u.role} onChange={e => handleRoleChange(u.id, e.target.value)}>
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  )}
                </td>
                <td style={{ fontSize: 13 }}>{u.project_count || 0}</td>
                <td style={{ fontSize: 13 }}>{u.task_count || 0}</td>
                <td style={{ fontSize: 13, color: 'var(--text-3)' }}>
                  {u.created_at ? format(parseISO(u.created_at), 'MMM d, yyyy') : '—'}
                </td>
                <td>
                  {u.id !== user.id && (
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u.id)}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
