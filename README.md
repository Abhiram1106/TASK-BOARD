# Task Board — Implementation + Learning Plan

This repository now contains a full-stack implementation with advanced UX and product features.

- `client/` → React + TypeScript + Redux Toolkit + RTK Query + React Hook Form + Drag/Drop
- `server/` → Node.js + Express + TypeScript + MongoDB Atlas (Mongoose)

## 1) What is already implemented

### Backend

- Express app with CORS + JSON middleware
- Health endpoint: `GET /health`
- Task CRUD endpoints:
  - `GET /api/tasks`
  - `GET /api/tasks/:id`
  - `POST /api/tasks`
  - `PUT /api/tasks/:id`
  - `DELETE /api/tasks/:id`
- Query support on `GET /api/tasks`: `search`, `priority`, `status`, `sort`, `page`, `limit`
- Request validation for task payloads (priority/status/date/title)
- Extended task model: `tags`, `subtasks`, `comments`
- MongoDB Atlas connection with indexed task collection
- Database preparation script for collection/index sync
- Strict TypeScript config

### Frontend

- Redux store + typed hooks
- RTK Query API slice with cache invalidation
- Advanced board controls: search, priority filter, status filter, sorting, pagination
- Board KPIs (total, completed, overdue)
- Keyboard shortcuts (`N`, `/`, `D`) and persistent dark mode
- Undo support after drag-and-drop move
- Rich task cards with tags, checklist progress, and inline comments
- Create/Edit modal with tags + subtasks authoring
- Drag and drop status update using `@hello-pangea/dnd`

## 2) Run the project locally

### Prerequisites

- Node.js 18+
- MongoDB Atlas cluster or local MongoDB instance

### Database setup

1. Create a MongoDB Atlas cluster.
2. Get the connection string from Atlas.
3. Configure environment:
   - Copy `server/.env.example` to `server/.env`
   - Fill `MONGODB_URI`
4. Prepare database indexes:
   - `cd server`
   - `npm run migrate`

### Start backend

- `cd server`
- `npm run dev`
- Runs on `http://localhost:3001`

### Start frontend

- `cd client`
- `npm run dev`
- Runs on `http://localhost:5173`

## 3) Interview-ready learning roadmap (7 days)

### Day 1 — TypeScript foundations

- Understand `interface`, `type`, unions, `Omit`, `Partial`, `Pick`
- Practice reading `client/src/types/task.ts` and `server/src/types/task.ts`

### Day 2 — Express + REST + error handling

- Trace request flow in `server/src/index.ts` and `server/src/routes/tasks.ts`
- Explain why every DB operation uses `try/catch`

### Day 3 — MongoDB Atlas + Mongoose

- Study schema/model in `server/src/models/Task.ts`
- Explain why the app uses document modeling for tags, subtasks, and comments

### Day 4 — Redux Toolkit

- Study UI state in `client/src/features/tasks/tasksSlice.ts`
- Practice dispatch/selector flow in board + modal

### Day 5 — RTK Query

- Study endpoint definitions in `client/src/features/tasks/tasksApi.ts`
- Explain `providesTags` / `invalidatesTags` and auto-refetching

### Day 6 — React Hook Form + controlled inputs

- Study `TaskModal.tsx`
- Understand `Controller`, validation rules, and `handleSubmit`

### Day 7 — Drag and drop + integration recap

- Study `TaskBoard.tsx` + `TaskColumn.tsx`
- Explain drop result to status update mutation

## 4) Suggested next upgrades (optional)

- Real-time updates with WebSocket (multi-user live board)
- Automated tests (API routes + component + E2E)
- Docker Compose for app + database one-command startup
- CI pipeline (lint, build, test)

## 5) Deployment

### Option A — Render only

- Use `render.yaml` at the repo root.
- Set `MONGODB_URI` and `CLIENT_ORIGIN` for the API service.
- Set `VITE_API_URL` for the static client service.

### Option B — Render API + Vercel client

- Deploy `server/` to Render with:
   - Build: `npm install && npm run build`
   - Start: `npm start`
- Deploy `client/` to Vercel with:
   - Build: `npm run build`
   - Output: `dist`
   - Env: `VITE_API_URL=https://your-api-url/api`

### Required environment variables

- Server:
   - `MONGODB_URI`
   - `CLIENT_ORIGIN`
   - `PORT`
- Client:
   - `VITE_API_URL`
