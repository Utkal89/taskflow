const express = require('express');
const { db } = require('../models/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard - user dashboard stats
router.get('/dashboard', authenticate, (req, res) => {
  const userId = req.user.id;
  const isAdmin = req.user.role === 'admin';

  let projectFilter = isAdmin ? '' : 'WHERE (p.owner_id = ? OR p.id IN (SELECT project_id FROM project_members WHERE user_id = ?))';
  let taskFilter = isAdmin ? '' : 'WHERE (t.assignee_id = ? OR t.created_by = ?)';

  const projectParams = isAdmin ? [] : [userId, userId];
  const taskParams = isAdmin ? [] : [userId, userId];

  const stats = {
    total_projects: db.prepare(`SELECT COUNT(*) as count FROM projects p ${projectFilter}`).get(...projectParams).count,
    active_projects: db.prepare(`SELECT COUNT(*) as count FROM projects p ${projectFilter} ${isAdmin ? 'WHERE' : 'AND'} p.status = 'active'`).get(...projectParams, ...(isAdmin ? [] : [])).count,
    total_tasks: db.prepare(`SELECT COUNT(*) as count FROM tasks t ${taskFilter}`).get(...taskParams).count,
    my_tasks: db.prepare('SELECT COUNT(*) as count FROM tasks WHERE assignee_id = ?').get(userId).count,
    overdue_tasks: db.prepare(`
      SELECT COUNT(*) as count FROM tasks t ${taskFilter} ${isAdmin || taskFilter === '' ? 'WHERE' : 'AND'} 
      t.deadline < date('now') AND t.status != 'done'
    `).get(...taskParams).count,
    completed_tasks: db.prepare(`SELECT COUNT(*) as count FROM tasks t ${taskFilter} ${isAdmin || taskFilter === '' ? 'WHERE' : 'AND'} t.status = 'done'`).get(...taskParams).count,
  };

  // Task status breakdown
  const tasksByStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM tasks t ${taskFilter}
    GROUP BY status
  `).all(...taskParams);

  // Task priority breakdown
  const tasksByPriority = db.prepare(`
    SELECT priority, COUNT(*) as count FROM tasks t ${taskFilter}
    GROUP BY priority
  `).all(...taskParams);

  // Recent tasks assigned to me
  const recentTasks = db.prepare(`
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.assignee_id = ?
    ORDER BY t.updated_at DESC LIMIT 5
  `).all(userId);

  // Overdue tasks
  const overdueTasks = db.prepare(`
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.deadline < date('now') AND t.status != 'done'
    ${isAdmin ? '' : 'AND (t.assignee_id = ? OR t.created_by = ?)'}
    ORDER BY t.deadline ASC LIMIT 5
  `).all(...(isAdmin ? [] : [userId, userId]));

  // Recent projects
  const recentProjects = db.prepare(`
    SELECT p.*, u.name as owner_name,
      (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
      (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'done') as done_count
    FROM projects p JOIN users u ON p.owner_id = u.id
    ${projectFilter}
    ORDER BY p.updated_at DESC LIMIT 4
  `).all(...projectParams);

  res.json({ stats, tasksByStatus, tasksByPriority, recentTasks, overdueTasks, recentProjects });
});

// GET /api/users - admin: all users, member: project teammates
router.get('/users', authenticate, (req, res) => {
  if (req.user.role === 'admin') {
    const users = db.prepare(`
      SELECT id, name, email, role, avatar_color, created_at,
        (SELECT COUNT(*) FROM project_members WHERE user_id = users.id) as project_count,
        (SELECT COUNT(*) FROM tasks WHERE assignee_id = users.id) as task_count
      FROM users ORDER BY created_at DESC
    `).all();
    return res.json({ users });
  }

  // Members see users in their projects
  const users = db.prepare(`
    SELECT DISTINCT u.id, u.name, u.email, u.role, u.avatar_color
    FROM users u
    JOIN project_members pm ON u.id = pm.user_id
    WHERE pm.project_id IN (
      SELECT project_id FROM project_members WHERE user_id = ?
    )
    ORDER BY u.name
  `).all(req.user.id);

  res.json({ users });
});

// GET /api/users/:id - admin only
router.get('/users/:id', authenticate, requireAdmin, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, avatar_color, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// PUT /api/users/:id/role - admin only
router.put('/users/:id/role', authenticate, requireAdmin, (req, res) => {
  const { role } = req.body;
  if (!['admin', 'member'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  db.prepare('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(role, req.params.id);
  const user = db.prepare('SELECT id, name, email, role, avatar_color FROM users WHERE id = ?').get(req.params.id);
  res.json({ user });
});

// DELETE /api/users/:id - admin only
router.delete('/users/:id', authenticate, requireAdmin, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'User deleted' });
});

module.exports = router;
