import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format, parseISO } from 'date-fns';

const PRIORITY_DOT = { low: '#8b9bc8', medium: '#fbbf24', high: '#fb923c', urgent: '#f87171' };

function StatCard({ label, value, sub, color }) {
  return (
    <div className="stat-card">
      <div className="label">{label}</div>
      <div className="value" style={color ? { color } : {}}>{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}  

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get().then(res => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page loading"><div className="spinner" /></div>;
  if (!data) return null;

  const { stats, recentTasks, overdueTasks, recentProjects } = data;
  const completionRate = stats.total_tasks > 0
    ? Math.round((stats.completed_tasks / stats.total_tasks) * 100) : 0;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Welcome back, {user?.name} 👋</div>
        </div>
        <Link to="/projects/new" className="btn btn-primary">+ New Project</Link>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <StatCard label="Total Projects" value={stats.total_projects} sub={`${stats.active_projects} active`} />
        <StatCard label="My Tasks" value={stats.my_tasks} />
        <StatCard label="Overdue" value={stats.overdue_tasks} color={stats.overdue_tasks > 0 ? 'var(--red)' : undefined} />
        <StatCard label="Completion Rate" value={`${completionRate}%`} sub={`${stats.completed_tasks}/${stats.total_tasks} tasks`} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Overdue Tasks */}
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ color: 'var(--red)' }}>🚨 Overdue Tasks</div>
          </div>
          {overdueTasks.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>
              ✓ No overdue tasks
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {overdueTasks.map(t => (
                <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--red-bg)', borderRadius: 'var(--radius)', border: '1px solid rgba(248,113,113,0.2)' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{t.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{t.project_name}</div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--red)', fontWeight: 600 }}>
                    {format(parseISO(t.deadline), 'MMM d')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">📋 My Recent Tasks</div>
            <Link to="/my-tasks" style={{ fontSize: 12, color: 'var(--accent-2)', textDecoration: 'none' }}>View all</Link>
          </div>
          {recentTasks.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>
              No tasks assigned to you yet
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentTasks.map(t => (
                <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_DOT[t.priority], flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{t.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{t.project_name}</div>
                    </div>
                  </div>
                  <span className={`badge badge-${t.status}`}>{t.status.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Projects */}
      {recentProjects.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div className="flex justify-between items-center mb-3">
            <div className="card-title">📁 Recent Projects</div>
            <Link to="/projects" style={{ fontSize: 12, color: 'var(--accent-2)', textDecoration: 'none' }}>All projects</Link>
          </div>
          <div className="project-grid">
            {recentProjects.map(p => {
              const progress = p.task_count > 0 ? Math.round((p.done_count / p.task_count) * 100) : 0;
              return (
                <Link key={p.id} to={`/projects/${p.id}`} className="project-card">
                  <div className="flex justify-between items-center mb-3">
                    <span className={`badge badge-${p.status}`}>{p.status}</span>
                    {p.deadline && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>Due {format(parseISO(p.deadline), 'MMM d')}</span>}
                  </div>
                  <div className="project-card-name">{p.name}</div>
                  <div className="project-card-stats">
                    <span className="project-stat"><strong>{p.task_count}</strong> tasks</span>
                    <span className="project-stat"><strong>{progress}%</strong> done</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
