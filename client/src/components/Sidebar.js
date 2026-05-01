import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function getInitials(name) {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="logo">
        <NavLink to="/" className="logo-mark">
          <div className="logo-icon">⚡</div>
          <span className="logo-text">TaskFlow</span>
        </NavLink>
      </div>

      <nav className="nav">
        <div className="nav-section">
          <div className="nav-section-title">Main</div>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="icon">📊</span> Dashboard
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="icon">📁</span> Projects
          </NavLink>
          <NavLink to="/my-tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="icon">✅</span> My Tasks
          </NavLink>
        </div>

        {user?.role === 'admin' && (
          <div className="nav-section">
            <div className="nav-section-title">Admin</div>
            <NavLink to="/admin/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="icon">👥</span> Users
            </NavLink>
          </div>
        )}
      </nav>

      <div className="sidebar-user">
        <div className="user-card" onClick={() => navigate('/profile')}>
          <div className="avatar" style={{ background: user?.avatar_color }}>
            {getInitials(user?.name)}
          </div>
          <div className="user-info">
            <div className="name">{user?.name}</div>
            <div className="role">{user?.role}</div>
          </div>
        </div>
        <button className="nav-link" style={{ color: 'var(--red)', marginTop: 4 }} onClick={handleLogout}>
          <span className="icon">🚪</span> Logout
        </button>
      </div>
    </aside>
  );
}
