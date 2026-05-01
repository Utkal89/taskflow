import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { projectsAPI, tasksAPI } from '../utils/api';
import { format, parseISO, isPast } from 'date-fns';

export default function MyTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  useEffect(() => {
    async function load() {
      const projRes = await projectsAPI.list();
      const allTasks = [];
      for (const p of projRes.data.projects) {
        const taskRes = await tasksAPI.list(p.id, { assignee_id: user.id });
        taskRes.data.tasks.forEach(t => {
          if (t.assignee_id === user.id) allTasks.push({ ...t, project_name: p.name });
        });
      }
      setTasks(allTasks);
      setLoading(false);
    }
    load();
  }, [user.id]);

  const filtered = tasks.filter(t => {
    if (filter !== 'all' && t.status !== filter) return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    return true;
  });

  const overdue = tasks.filter(t => t.deadline && isPast(parseISO(t.deadline)) && t.status !== 'done');

  if (loading) return <div className="page loading"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">My Tasks</div>
          <div className="page-subtitle">{tasks.length} tasks assigned to you</div>
        </div>
      </div>

      {overdue.length > 0 && (
        <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 'var(--radius)', padding: '12px 16px', marginBottom: 20, fontSize: 13, color: 'var(--red)' }}>
          ⚠️ You have <strong>{overdue.length}</strong> overdue task{overdue.length > 1 ? 's' : ''}
        </div>
      )}

      <div className="filter-bar">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['all', 'todo', 'in_progress', 'review', 'done'].map(s => (
            <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter(s)}>{s === 'all' ? 'All' : s.replace('_', ' ')}</button>
          ))}
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={priorityFilter}
          onChange={e => setPriorityFilter(e.target.value)}>
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">✅</div>
          <h3>No tasks</h3>
          <p>You have no tasks matching this filter</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Deadline</th></tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id}>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</div>
                    {t.description && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{t.description.slice(0, 80)}</div>}
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--text-2)' }}>{t.project_name}</td>
                  <td><span className={`badge badge-${t.status}`}>{t.status.replace('_', ' ')}</span></td>
                  <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                  <td>
                    {t.deadline ? (
                      <span style={{ fontSize: 13, color: isPast(parseISO(t.deadline)) && t.status !== 'done' ? 'var(--red)' : 'var(--text-2)', fontWeight: isPast(parseISO(t.deadline)) && t.status !== 'done' ? 700 : 400 }}>
                        {isPast(parseISO(t.deadline)) && t.status !== 'done' ? '⚠️ ' : ''}{format(parseISO(t.deadline), 'MMM d, yyyy')}
                      </span>
                    ) : <span style={{ color: 'var(--text-3)' }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
