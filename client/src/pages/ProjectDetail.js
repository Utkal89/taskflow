import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsAPI, tasksAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { format, parseISO, isPast } from 'date-fns';

function getInitials(name) {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}

const COLUMNS = [
  { key: 'todo', label: 'To Do', color: 'var(--text-2)' },
  { key: 'in_progress', label: 'In Progress', color: 'var(--yellow)' },
  { key: 'review', label: 'In Review', color: 'var(--purple)' },
  { key: 'done', label: 'Done', color: 'var(--green)' },
];

function TaskModal({ project, members, task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    assignee_id: task?.assignee_id || '',
    deadline: task?.deadline?.slice(0, 10) || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...form, assignee_id: form.assignee_id || null, deadline: form.deadline || null };
      let res;
      if (task) {
        res = await tasksAPI.update(project.id, task.id, data);
      } else {
        res = await tasksAPI.create(project.id, data);
      }
      toast.success(task ? 'Task updated!' : 'Task created!');
      onSave(res.data.task, !!task);
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{task ? 'Edit Task' : 'New Task'}</div>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" required value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Details..." />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id}
                  onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value }))}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input className="form-input" type="date" value={form.deadline}
                  onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer" style={{ padding: 0, marginTop: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : (task ? 'Update Task' : 'Create Task')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function MemberModal({ project, onClose, onAdd }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await projectsAPI.addMember(project.id, { email, role });
      toast.success('Member added!');
      onAdd(res.data.member);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">Add Member</div>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" type="email" required value={email}
                onChange={e => setEmail(e.target.value)} placeholder="member@example.com" />
              <div className="form-hint">User must have a TaskFlow account</div>
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" value={role} onChange={e => setRole(e.target.value)}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="modal-footer" style={{ padding: 0, marginTop: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Adding...' : 'Add Member'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [view, setView] = useState('kanban');
  const [activeTab, setActiveTab] = useState('tasks');

  const load = useCallback(async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        projectsAPI.get(id),
        tasksAPI.list(id),
      ]);
      setProject(projRes.data.project);
      setMembers(projRes.data.members);
      setTasks(taskRes.data.tasks);
    } catch (err) {
      toast.error('Project not found');
      navigate('/projects');
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const isProjectAdmin = project && (user.role === 'admin' || project.owner_id === user.id ||
    members.find(m => m.id === user.id)?.role === 'admin');

  const handleTaskSave = (task, isEdit) => {
    if (isEdit) {
      setTasks(prev => prev.map(t => t.id === task.id ? task : t));
    } else {
      setTasks(prev => [task, ...prev]);
    }
    setShowTaskModal(false);
    setEditTask(null);
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    await tasksAPI.delete(id, taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
    toast.success('Task deleted');
  };

  const handleStatusChange = async (taskId, newStatus) => {
    const res = await tasksAPI.update(id, taskId, { status: newStatus });
    setTasks(prev => prev.map(t => t.id === taskId ? res.data.task : t));
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    await projectsAPI.delete(id);
    toast.success('Project deleted');
    navigate('/projects');
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    await projectsAPI.removeMember(id, userId);
    setMembers(prev => prev.filter(m => m.id !== userId));
    toast.success('Member removed');
  };

  if (loading) return <div className="page loading"><div className="spinner" /></div>;
  if (!project) return null;

  const progress = tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100) : 0;

  return (
    <div className="page">
      {showTaskModal && (
        <TaskModal project={project} members={members} task={editTask}
          onClose={() => { setShowTaskModal(false); setEditTask(null); }}
          onSave={handleTaskSave} />
      )}
      {showMemberModal && (
        <MemberModal project={project}
          onClose={() => setShowMemberModal(false)}
          onAdd={m => { setMembers(prev => [...prev, m]); setShowMemberModal(false); }} />
      )}

      {/* Header */}
      <div className="page-header">
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>
            <span onClick={() => navigate('/projects')} style={{ cursor: 'pointer', color: 'var(--accent-2)' }}>Projects</span> / {project.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="page-title">{project.name}</div>
            <span className={`badge badge-${project.status}`}>{project.status}</span>
          </div>
          {project.description && <div className="page-subtitle">{project.description}</div>}
          <div style={{ marginTop: 12, display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-3)' }}>
            <span>👥 {members.length} members</span>
            <span>✅ {tasks.length} tasks · {progress}% complete</span>
            {project.deadline && <span>📅 Due {format(parseISO(project.deadline), 'MMM d, yyyy')}</span>}
          </div>
          <div className="progress-bar" style={{ marginTop: 10, width: 300 }}>
            <div className={`progress-fill ${progress === 100 ? 'green' : ''}`} style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          {isProjectAdmin && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowMemberModal(true)}>+ Member</button>
              <button className="btn btn-danger btn-sm" onClick={handleDeleteProject}>Delete</button>
            </>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Task</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>Tasks</button>
        <button className={`tab ${activeTab === 'members' ? 'active' : ''}`} onClick={() => setActiveTab('members')}>Members ({members.length})</button>
      </div>

      {activeTab === 'tasks' && (
        <>
          {/* View toggle */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <button className={`btn btn-sm ${view === 'kanban' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('kanban')}>🗂 Kanban</button>
            <button className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('list')}>📋 List</button>
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✅</div>
              <h3>No tasks yet</h3>
              <p>Create the first task for this project</p>
              <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>Create Task</button>
            </div>
          ) : view === 'kanban' ? (
            <div className="kanban-board">
              {COLUMNS.map(col => {
                const colTasks = tasks.filter(t => t.status === col.key);
                return (
                  <div key={col.key} className="kanban-col">
                    <div className="kanban-col-header">
                      <span className="kanban-col-title" style={{ color: col.color }}>{col.label}</span>
                      <span className="kanban-count">{colTasks.length}</span>
                    </div>
                    <div className="kanban-tasks">
                      {colTasks.map(task => (
                        <div key={task.id} className="task-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                            <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button className="btn btn-ghost btn-sm btn-icon" style={{ padding: '2px 6px', fontSize: 11 }}
                                onClick={() => { setEditTask(task); setShowTaskModal(true); }}>✏️</button>
                              {isProjectAdmin && <button className="btn btn-danger btn-sm btn-icon" style={{ padding: '2px 6px', fontSize: 11 }}
                                onClick={() => handleDeleteTask(task.id)}>🗑</button>}
                            </div>
                          </div>
                          <div className="task-card-title">{task.title}</div>
                          {task.description && <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{task.description}</div>}
                          <div className="task-card-meta">
                            {task.assignee_name && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <div className="avatar" style={{ width: 20, height: 20, fontSize: 9, borderRadius: 4, background: task.assignee_color }}>{getInitials(task.assignee_name)}</div>
                                <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{task.assignee_name}</span>
                              </div>
                            )}
                            {task.deadline && (
                              <span style={{ fontSize: 11, color: isPast(parseISO(task.deadline)) && task.status !== 'done' ? 'var(--red)' : 'var(--text-3)' }}>
                                📅 {format(parseISO(task.deadline), 'MMM d')}
                              </span>
                            )}
                          </div>
                          <select className="form-select" style={{ marginTop: 8, padding: '4px 8px', fontSize: 12 }}
                            value={task.status} onChange={e => handleStatusChange(task.id, e.target.value)}>
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="done">Done</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Deadline</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => (
                    <tr key={task.id}>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{task.title}</div>
                        {task.description && <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{task.description.slice(0, 60)}...</div>}
                      </td>
                      <td><span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span></td>
                      <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                      <td>
                        {task.assignee_name ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div className="avatar" style={{ width: 24, height: 24, fontSize: 10, background: task.assignee_color }}>{getInitials(task.assignee_name)}</div>
                            <span style={{ fontSize: 13 }}>{task.assignee_name}</span>
                          </div>
                        ) : <span style={{ color: 'var(--text-3)', fontSize: 13 }}>—</span>}
                      </td>
                      <td>
                        {task.deadline ? (
                          <span className={isPast(parseISO(task.deadline)) && task.status !== 'done' ? 'overdue' : ''} style={{ fontSize: 13 }}>
                            {format(parseISO(task.deadline), 'MMM d, yyyy')}
                          </span>
                        ) : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => { setEditTask(task); setShowTaskModal(true); }}>Edit</button>
                          {isProjectAdmin && <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(task.id)}>Delete</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'members' && (
        <div>
          {isProjectAdmin && (
            <div style={{ marginBottom: 16 }}>
              <button className="btn btn-primary btn-sm" onClick={() => setShowMemberModal(true)}>+ Add Member</button>
            </div>
          )}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Member</th><th>Email</th><th>Project Role</th>{isProjectAdmin && <th>Actions</th>}</tr>
              </thead>
              <tbody>
                {members.map(m => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: m.avatar_color }}>{getInitials(m.name)}</div>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{m.name}</span>
                        {m.id === project.owner_id && <span className="badge badge-admin" style={{ fontSize: 10 }}>Owner</span>}
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-3)', fontSize: 13 }}>{m.email}</td>
                    <td><span className={`badge badge-${m.role}`}>{m.role}</span></td>
                    {isProjectAdmin && (
                      <td>
                        {m.id !== project.owner_id && m.id !== user.id && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleRemoveMember(m.id)}>Remove</button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
