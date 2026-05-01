# ⚡ TaskFlow - Team Task Manager

A full-stack team task management application with role-based access control, built with Node.js/Express + React + SQLite. Designed for single-service Railway deployment.

## Features

- **Authentication** — JWT-based signup/login with role selection
- **Role-based Access** — Admin (full control) and Member roles
- **Projects** — Create, manage, and track team projects with deadlines
- **Tasks** — Create, assign, prioritize, and track tasks with Kanban and List views
- **Team Management** — Add/remove project members, assign project-level roles
- **Dashboard** — Overdue alerts, completion stats, recent activity
- **Comments** — Task-level comments (API ready)

## Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js + Express |
| Database | SQLite (better-sqlite3) |
| Auth | JWT + bcrypt |
| Frontend | React 18 + React Router 6 |
| Deployment | Railway (single service) |

---

## 🚀 Deploy to Railway

### Method 1: Deploy from GitHub (Recommended)

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Select your repo
4. Railway auto-detects the build config from `railway.toml`
5. Add environment variables (see below)
6. Deploy! ✅

### Method 2: Railway CLI

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# In the project directory
railway init
railway up
```

### Required Environment Variables (Railway Variables tab)

| Variable | Value | Notes |
|----------|-------|-------|
| `JWT_SECRET` | `your-random-secret-here` | **Required** - Use a long random string |
| `NODE_ENV` | `production` | Optional but recommended |

**Generate a secure JWT_SECRET:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Railway Volume (for persistent database)

By default, SQLite data is stored in the container and **will reset on redeploy**. For persistent data:

1. In Railway dashboard → your service → Volumes
2. Add a volume mounted at `/data`
3. Add environment variable: `DB_DIR=/data`

---

## 💻 Local Development

```bash
# Install all dependencies (root + client)
npm run install-all

# Build the React frontend
cd client && npm run build && cd ..

# Start the server (serves both API and React)
npm start
```

The app will be available at `http://localhost:5000`

### Development mode (with hot-reload)

Terminal 1 (backend):
```bash
npm run dev
```

Terminal 2 (frontend):
```bash
cd client
npm start
```

Frontend runs on `http://localhost:3000` and proxies API calls to port 5000.

---

## API Endpoints

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/signup` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Auth |
| PUT | `/api/auth/profile` | Auth |

### Projects
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/projects` | Auth |
| POST | `/api/projects` | Auth |
| GET | `/api/projects/:id` | Project member |
| PUT | `/api/projects/:id` | Project admin |
| DELETE | `/api/projects/:id` | Project owner/admin |
| POST | `/api/projects/:id/members` | Project admin |
| DELETE | `/api/projects/:id/members/:userId` | Project admin |

### Tasks
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/projects/:projectId/tasks` | Project member |
| POST | `/api/projects/:projectId/tasks` | Project member |
| GET | `/api/projects/:projectId/tasks/:taskId` | Project member |
| PUT | `/api/projects/:projectId/tasks/:taskId` | Project member |
| DELETE | `/api/projects/:projectId/tasks/:taskId` | Task creator/admin |
| POST | `/api/projects/:projectId/tasks/:taskId/comments` | Project member |

### Dashboard & Admin
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/dashboard` | Auth |
| GET | `/api/users` | Auth |
| PUT | `/api/users/:id/role` | Admin |
| DELETE | `/api/users/:id` | Admin |
| GET | `/api/health` | Public |

---

## Project Structure

```
taskflow/
├── server/
│   ├── index.js           # Express app entry point
│   ├── models/
│   │   └── database.js    # SQLite init & schema
│   ├── middleware/
│   │   └── auth.js        # JWT + RBAC middleware
│   └── routes/
│       ├── auth.js        # Auth endpoints
│       ├── projects.js    # Project CRUD + members
│       ├── tasks.js       # Task CRUD + comments
│       └── dashboard.js   # Stats + user management
├── client/
│   ├── public/index.html
│   └── src/
│       ├── App.js         # Routes + layout
│       ├── index.css      # Global styles
│       ├── context/       # Auth + Toast providers
│       ├── pages/         # Page components
│       ├── components/    # Shared components
│       └── utils/api.js   # Axios + API helpers
├── package.json           # Root (server deps + build scripts)
├── railway.toml           # Railway deployment config
└── .env.example           # Environment variable template
```
# taskflow
