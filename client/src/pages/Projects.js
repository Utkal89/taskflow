import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { projectsAPI } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { format, parseISO } from 'date-fns';

function ProjectModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: '', description: '', deadline: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await projectsAPI.create(form);
      toast.success('Project created!');
      onSave(res.data.project);
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">New Project</div>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Name *</label>
              <input className="form-input" required value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="My Awesome Project" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What is this project about?" />
            </div>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input className="form-input" type="date" value={form.deadline}
                onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
            </div>
            <div className="modal-footer" style={{ padding: 0, marginTop: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Check for /projects/new route via query
    if (window.location.pathname === '/projects/new') setShowModal(true);
    projectsAPI.list().then(res => setProjects(res.data.projects)).finally(() => setLoading(false));
  }, []);

  const filtered = projects.filter(p => {
    if (filter !== 'all' && p.status !== filter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (loading) return <div className="page loading"><div className="spinner" /></div>;

  return (
    <div className="page">
      {showModal && <ProjectModal onClose={() => setShowModal(false)} onSave={p => { setProjects(prev => [p, ...prev]); setShowModal(false); navigate(`/projects/${p.id}`); }} />}

      <div className="page-header">
        <div>
          <div className="page-title">Projects</div>
          <div className="page-subtitle">{projects.length} total projects</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>

      <div className="filter-bar">
        <div className="search-input">
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search projects..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        {['all', 'active', 'completed', 'archived'].map(s => (
          <button key={s} className={`btn ${filter === s ? 'btn-primary' : 'btn-ghost'} btn-sm`}
            onClick={() => setFilter(s)}>{s.charAt(0).toUpperCase() + s.slice(1)}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📁</div>
          <h3>No projects yet</h3>
          <p>Create your first project to get started</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Create Project</button>
        </div>
      ) : (
        <div className="project-grid">
          {filtered.map(p => {
            const progress = p.task_count > 0 ? Math.round((p.done_count / p.task_count) * 100) : 0;
            return (
              <Link key={p.id} to={`/projects/${p.id}`} className="project-card">
                <div className="flex justify-between items-center mb-3">
                  <span className={`badge badge-${p.status}`}>{p.status}</span>
                  {p.deadline && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>
                    Due {format(parseISO(p.deadline), 'MMM d, yyyy')}
                  </span>}
                </div>
                <div className="project-card-name">{p.name}</div>
                {p.description && <div className="project-card-desc">{p.description}</div>}
                <div className="project-card-stats">
                  <span className="project-stat"><strong>{p.task_count}</strong> tasks</span>
                  <span className="project-stat"><strong>{p.done_count}</strong> done</span>
                  <span className="project-stat"><strong>{p.member_count}</strong> members</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${progress === 100 ? 'green' : ''}`} style={{ width: `${progress}%` }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>
                  by {p.owner_name} · {progress}% complete
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
