# 🗂️ Task Board POC — Complete Learning Guide

> Everything you need to understand, build, and master this project: **React + Redux Toolkit + RTK Query + Node.js + Express + PostgreSQL + TypeScript**

---

## 📚 Table of Contents

1. [Big Picture — What Are We Building?](#1-big-picture)
2. [Technology Stack — Why Each Choice?](#2-technology-stack)
3. [Project Structure](#3-project-structure)
4. [TypeScript Fundamentals for This Project](#4-typescript)
5. [Backend Deep Dive — Node.js + Express](#5-backend)
6. [Database — PostgreSQL](#6-database)
7. [Frontend Deep Dive — React](#7-frontend)
8. [State Management — Redux Toolkit](#8-redux-toolkit)
9. [API Layer — RTK Query](#9-rtk-query)
10. [Forms — React Hook Form](#10-react-hook-form)
11. [Drag and Drop](#11-drag-and-drop)
12. [Complete Code Walkthrough](#12-complete-code)
13. [README Template](#13-readme)
14. [Common Mistakes & How to Avoid Them](#14-common-mistakes)
15. [Mental Model Summary](#15-mental-model)

---

## 1. Big Picture

### What Are We Building?

A **Task Board** — a simplified Trello. Think of it as a whiteboard with three columns:

```
┌─────────────┐   ┌──────────────┐   ┌──────────┐
│   TO DO     │   │ IN PROGRESS  │   │   DONE   │
│─────────────│   │──────────────│   │──────────│
│ [Task Card] │   │ [Task Card]  │   │          │
│ [Task Card] │   │              │   │          │
└─────────────┘   └──────────────┘   └──────────┘
```

Each **Task Card** has:
- Title (e.g., "Design login page")
- Description (details)
- Priority: Low / Medium / High
- Due Date
- Status: To Do / In Progress / Done

Users can:
- ✅ **Create** a new task (via a form)
- ✅ **View** all tasks grouped by status
- ✅ **Update** a task's details (click to edit)
- ✅ **Drag** a card to change its status column
- ✅ **Delete** a task

### How the Full Stack Fits Together

```
Browser (React App)
      │
      │  HTTP Requests (via RTK Query)
      ▼
Express Server (Node.js)
      │
      │  SQL Queries
      ▼
PostgreSQL Database
```

The **Frontend** is what users see and interact with.  
The **Backend** is a server that handles business logic and talks to the database.  
The **Database** stores all data permanently.

---

## 2. Technology Stack

### Why Each Technology?

| Technology | What it is | Why we use it |
|---|---|---|
| **React** | UI library | Declarative, component-based. Industry standard. |
| **TypeScript** | Typed JavaScript | Catches bugs at compile time, better DX |
| **Redux Toolkit** | State manager | Predictable global state, avoids prop drilling |
| **RTK Query** | API client built into Redux | Handles caching, loading, error states automatically |
| **React Hook Form** | Form library | Performance-first forms, minimal re-renders |
| **Node.js** | JS runtime for backend | Same language (TS) on FE + BE |
| **Express** | Web framework | Minimal, flexible HTTP server |
| **PostgreSQL** | Relational database | Structured data, reliable, ACID compliant |

### What is TypeScript and Why?

TypeScript = JavaScript + Types.

```typescript
// JavaScript — no safety net
function createTask(title, priority) {
  // What if someone passes priority = "urgent"? 
  // No error until runtime!
}

// TypeScript — compile-time safety
type Priority = "Low" | "Medium" | "High";

function createTask(title: string, priority: Priority) {
  // TypeScript will YELL if you pass "urgent" or a number
  // Error caught before your code even runs!
}
```

**The Rule: No `any` type.** Using `any` defeats the purpose of TypeScript — it turns off type checking for that value.

---

## 3. Project Structure

```
task-board/
├── client/                        # Frontend React app
│   ├── src/
│   │   ├── app/
│   │   │   └── store.ts           # Redux store configuration
│   │   ├── features/
│   │   │   └── tasks/
│   │   │       ├── tasksApi.ts    # RTK Query API slice
│   │   │       ├── tasksSlice.ts  # Redux UI state slice
│   │   │       ├── TaskBoard.tsx  # Main board component
│   │   │       ├── TaskColumn.tsx # Single status column
│   │   │       ├── TaskCard.tsx   # Individual task card
│   │   │       └── TaskModal.tsx  # Create/Edit modal form
│   │   ├── types/
│   │   │   └── task.ts            # Shared TypeScript types
│   │   └── main.tsx               # App entry point
│   ├── package.json
│   └── tsconfig.json
│
└── server/                        # Backend Express app
    ├── src/
    │   ├── routes/
    │   │   └── tasks.ts           # Task route handlers
    │   ├── db/
    │   │   ├── index.ts           # DB connection pool
    │   │   └── migrate.ts         # Table creation script
    │   ├── types/
    │   │   └── task.ts            # Shared types (mirrors client)
    │   └── index.ts               # Express app entry point
    ├── package.json
    └── tsconfig.json
```

---

## 4. TypeScript

### The Core Concepts You Need

#### Interfaces vs Types

```typescript
// Interface — for object shapes (preferred for data models)
interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string; // ISO date string "2024-12-31"
  createdAt: string;
  updatedAt: string;
}

// Type alias — for unions, primitives, computed types
type Priority = "Low" | "Medium" | "High";
type Status = "To Do" | "In Progress" | "Done";

// For creating a new task (no id/timestamps yet)
type CreateTaskDTO = Omit<Task, "id" | "createdAt" | "updatedAt">;

// For updating — all fields optional except id
type UpdateTaskDTO = Partial<Omit<Task, "id">> & { id: string };
```

#### Generic Types

```typescript
// A generic API response wrapper
interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

// Usage:
// ApiResponse<Task>    → data is a single Task
// ApiResponse<Task[]>  → data is an array of Tasks
```

#### Why `Omit`, `Partial`, `Pick`?

These are **utility types** — they let you derive new types from existing ones without repeating yourself:

```typescript
interface Task {
  id: string;
  title: string;
  priority: Priority;
  createdAt: string;
}

// Omit — remove fields
type CreateTaskDTO = Omit<Task, "id" | "createdAt">;
// Result: { title: string; priority: Priority }

// Partial — make all fields optional
type UpdateTaskDTO = Partial<Task>;
// Result: { id?: string; title?: string; priority?: Priority; ... }

// Pick — keep only specific fields
type TaskSummary = Pick<Task, "id" | "title">;
// Result: { id: string; title: string }
```

---

## 5. Backend

### How Express Works

Express is a thin wrapper around Node's HTTP server. Here's the mental model:

```
HTTP Request comes in
        │
        ▼
Middleware chain (runs in order)
  │ express.json()    → parses request body as JSON
  │ cors()            → allows cross-origin requests from frontend
  │ your middleware   → logging, auth, etc.
        │
        ▼
Route handler matches (e.g., GET /api/tasks)
        │
        ▼
Handler runs → queries DB → sends response
```

### Setting Up the Express Server

```typescript
// server/src/index.ts
import express from "express";
import cors from "cors";
import taskRoutes from "./routes/tasks";

const app = express();
const PORT = process.env.PORT || 3001;

// MIDDLEWARE — runs before every request
app.use(cors({ origin: "http://localhost:5173" })); // Allow Vite dev server
app.use(express.json()); // Parse JSON request bodies

// ROUTES — delegate to route handlers
app.use("/api/tasks", taskRoutes);

// GLOBAL ERROR HANDLER — catches errors thrown in routes
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

### REST API Design

**REST** = Representational State Transfer. It's a convention for URL + HTTP method → action mapping:

| HTTP Method | URL | Action | Request Body | Response |
|---|---|---|---|---|
| `GET` | `/api/tasks` | Get all tasks | None | `Task[]` |
| `GET` | `/api/tasks/:id` | Get one task | None | `Task` |
| `POST` | `/api/tasks` | Create task | `CreateTaskDTO` | `Task` |
| `PUT` | `/api/tasks/:id` | Update task | `UpdateTaskDTO` | `Task` |
| `DELETE` | `/api/tasks/:id` | Delete task | None | `{ message }` |

### Route Handlers

```typescript
// server/src/routes/tasks.ts
import { Router, Request, Response } from "express";
import { pool } from "../db";
import { Task, CreateTaskDTO, UpdateTaskDTO } from "../types/task";

const router = Router();

// GET /api/tasks — fetch all tasks
router.get("/", async (req: Request, res: Response) => {
  try {
    const result = await pool.query<Task>(
      "SELECT * FROM tasks ORDER BY created_at DESC"
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch tasks" });
  }
});

// POST /api/tasks — create a new task
router.post("/", async (req: Request<{}, {}, CreateTaskDTO>, res: Response) => {
  const { title, description, priority, status, dueDate } = req.body;

  // Basic validation
  if (!title || !priority || !status) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    const result = await pool.query<Task>(
      `INSERT INTO tasks (title, description, priority, status, due_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, description, priority, status, dueDate]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create task" });
  }
});

// PUT /api/tasks/:id — update a task
router.put("/:id", async (req: Request<{ id: string }, {}, UpdateTaskDTO>, res: Response) => {
  const { id } = req.params;
  const { title, description, priority, status, dueDate } = req.body;

  try {
    const result = await pool.query<Task>(
      `UPDATE tasks
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           priority = COALESCE($3, priority),
           status = COALESCE($4, status),
           due_date = COALESCE($5, due_date),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [title, description, priority, status, dueDate, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update task" });
  }
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req: Request<{ id: string }>, res: Response) => {
  const { id } = req.params;

  try {
    const result = await pool.query("DELETE FROM tasks WHERE id = $1 RETURNING id", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.json({ success: true, message: "Task deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete task" });
  }
});

export default router;
```

### Why `try/catch` in Every Handler?

Database calls are **async** — they can fail (network issues, bad SQL, DB down). Without try/catch, an unhandled error crashes your server process. With it, you can return a proper error response to the client.

---

## 6. Database

### PostgreSQL Concepts

**PostgreSQL** is a relational database. Data lives in **tables** (like spreadsheets), and rows are linked by **foreign keys**.

For this project, we only need one table: `tasks`.

### Creating the Table (Migration)

```typescript
// server/src/db/migrate.ts
import { pool } from "./index";

const migrate = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title       VARCHAR(255) NOT NULL,
      description TEXT,
      priority    VARCHAR(10) NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
      status      VARCHAR(20) NOT NULL DEFAULT 'To Do'
                  CHECK (status IN ('To Do', 'In Progress', 'Done')),
      due_date    DATE,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  console.log("✅ Migration complete");
  await pool.end();
};

migrate().catch(console.error);
```

**Key concepts:**

| SQL Concept | Explanation |
|---|---|
| `UUID PRIMARY KEY` | Unique ID for each row, auto-generated |
| `NOT NULL` | This column must have a value |
| `CHECK (...)` | Database-level validation constraint |
| `DEFAULT NOW()` | Auto-populate timestamp on insert |
| `VARCHAR(255)` | String, max 255 characters |
| `TIMESTAMPTZ` | Timestamp with timezone |

### Database Connection Pool

```typescript
// server/src/db/index.ts
import { Pool } from "pg";

// A pool manages multiple DB connections efficiently
// Instead of opening/closing a connection per query,
// it reuses connections from a pool of (default) 10
export const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || "taskboard",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
});

// Test the connection on startup
pool.on("connect", () => console.log("✅ DB connected"));
pool.on("error", (err) => console.error("DB error:", err));
```

### Parameterized Queries — Security Critical!

```typescript
// ❌ NEVER DO THIS — SQL Injection vulnerability
const result = await pool.query(`SELECT * FROM tasks WHERE id = '${id}'`);
// If id = "'; DROP TABLE tasks; --" → your table is gone

// ✅ ALWAYS DO THIS — parameterized query
const result = await pool.query("SELECT * FROM tasks WHERE id = $1", [id]);
// pg escapes the value safely — no injection possible
```

---

## 7. Frontend

### React Component Architecture

```
<App>
  └── <Provider store={store}>         ← Redux store injected here
        └── <TaskBoard>                ← Main board, fetches all tasks
              ├── <TaskColumn status="To Do">
              │     ├── <TaskCard task={...} />
              │     └── <TaskCard task={...} />
              ├── <TaskColumn status="In Progress">
              │     └── <TaskCard task={...} />
              └── <TaskColumn status="Done">
                    └── <TaskModal />  ← Conditionally shown
```

### TaskBoard Component

```tsx
// client/src/features/tasks/TaskBoard.tsx
import React from "react";
import { useGetTasksQuery } from "./tasksApi";
import { TaskColumn } from "./TaskColumn";
import { Status } from "../../types/task";

const STATUSES: Status[] = ["To Do", "In Progress", "Done"];

export const TaskBoard: React.FC = () => {
  // RTK Query hook — handles fetch, loading, error states
  const { data, isLoading, isError } = useGetTasksQuery();

  if (isLoading) return <div>Loading tasks...</div>;
  if (isError) return <div>Error loading tasks. Please retry.</div>;

  return (
    <div className="board">
      {STATUSES.map((status) => (
        <TaskColumn
          key={status}
          status={status}
          tasks={(data ?? []).filter((task) => task.status === status)}
        />
      ))}
    </div>
  );
};
```

### TaskCard Component

```tsx
// client/src/features/tasks/TaskCard.tsx
import React from "react";
import { useDispatch } from "react-redux";
import { openModal, setSelectedTaskId } from "./tasksSlice";
import { useDeleteTaskMutation } from "./tasksApi";
import { Task } from "../../types/task";

interface TaskCardProps {
  task: Task;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const dispatch = useDispatch();
  const [deleteTask] = useDeleteTaskMutation();

  const handleEdit = () => {
    dispatch(setSelectedTaskId(task.id));
    dispatch(openModal());
  };

  const handleDelete = async () => {
    if (window.confirm("Delete this task?")) {
      await deleteTask(task.id);
    }
  };

  const priorityColors = {
    Low: "green",
    Medium: "orange",
    High: "red",
  };

  return (
    <div className="task-card" draggable>
      <div className="task-card__header">
        <h3>{task.title}</h3>
        <span
          className="priority-badge"
          style={{ color: priorityColors[task.priority] }}
        >
          {task.priority}
        </span>
      </div>
      <p>{task.description}</p>
      <p className="due-date">Due: {new Date(task.dueDate).toLocaleDateString()}</p>
      <div className="task-card__actions">
        <button onClick={handleEdit}>Edit</button>
        <button onClick={handleDelete}>Delete</button>
      </div>
    </div>
  );
};
```

---

## 8. Redux Toolkit

### Why Redux? What Problem Does It Solve?

Imagine you have 3 nested components and the deepest one needs to know if a modal is open. Without Redux, you'd **"prop drill"** — pass the state down through every parent:

```
<App isModalOpen={state} setModalOpen={fn}>
  └── <TaskBoard isModalOpen={isModalOpen} setModalOpen={setModalOpen}>
        └── <TaskCard isModalOpen={isModalOpen} setModalOpen={setModalOpen}>
              └── <EditButton setModalOpen={setModalOpen}> ← finally uses it
```

With Redux, any component can **directly read from or write to the global store**:

```
Redux Store { isModalOpen: false }
       ↑                    ↑
<EditButton>          <TaskModal>
dispatches             reads from
openModal()            store
```

### The Redux Flow

```
User clicks "Add Task"
        │
        ▼
Dispatch Action: { type: "tasks/openModal" }
        │
        ▼
Reducer processes action
        │
        ▼
Store state updates: { isModalOpen: true }
        │
        ▼
All subscribed components re-render
        │
        ▼
<TaskModal> sees isModalOpen = true → renders
```

### UI State Slice (tasksSlice.ts)

This slice manages **UI state** — things like "is the modal open?" and "which task is selected for editing?". This is separate from the server data (which RTK Query handles).

```typescript
// client/src/features/tasks/tasksSlice.ts
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface TasksUIState {
  isModalOpen: boolean;
  selectedTaskId: string | null;
  activeFilter: Priority | "All";
}

const initialState: TasksUIState = {
  isModalOpen: false,
  selectedTaskId: null,
  activeFilter: "All",
};

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    openModal(state) {
      state.isModalOpen = true;
      // Redux Toolkit uses Immer — you CAN mutate directly!
      // It converts this to an immutable update under the hood.
    },
    closeModal(state) {
      state.isModalOpen = false;
      state.selectedTaskId = null; // Clear selection when closing
    },
    setSelectedTaskId(state, action: PayloadAction<string | null>) {
      state.selectedTaskId = action.payload;
    },
    setActiveFilter(state, action: PayloadAction<Priority | "All">) {
      state.activeFilter = action.payload;
    },
  },
});

// Export actions (used in components with dispatch)
export const { openModal, closeModal, setSelectedTaskId, setActiveFilter } =
  tasksSlice.actions;

// Export reducer (used in store configuration)
export default tasksSlice.reducer;

// Selectors — functions to read specific state
export const selectIsModalOpen = (state: RootState) => state.tasks.isModalOpen;
export const selectSelectedTaskId = (state: RootState) => state.tasks.selectedTaskId;
```

### Store Configuration

```typescript
// client/src/app/store.ts
import { configureStore } from "@reduxjs/toolkit";
import tasksReducer from "../features/tasks/tasksSlice";
import { tasksApi } from "../features/tasks/tasksApi";

export const store = configureStore({
  reducer: {
    tasks: tasksReducer,            // UI state
    [tasksApi.reducerPath]: tasksApi.reducer, // RTK Query cache
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(tasksApi.middleware), // Required for RTK Query
});

// Export types for use in components
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed hooks (use these instead of plain useSelector/useDispatch)
// client/src/app/hooks.ts
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
```

---

## 9. RTK Query

### What RTK Query Does For You

Without RTK Query, every API call requires boilerplate:

```typescript
// ❌ Manual fetch — lots of boilerplate
const [tasks, setTasks] = useState([]);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

useEffect(() => {
  setLoading(true);
  fetch("/api/tasks")
    .then(res => res.json())
    .then(data => { setTasks(data); setLoading(false); })
    .catch(err => { setError(err); setLoading(false); });
}, []);
```

With RTK Query:

```typescript
// ✅ RTK Query — one line, get everything
const { data: tasks, isLoading, isError } = useGetTasksQuery();
// That's it. Caching, refetching, loading states — all handled.
```

### Defining the API Slice

```typescript
// client/src/features/tasks/tasksApi.ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { Task, CreateTaskDTO, UpdateTaskDTO } from "../../types/task";

export const tasksApi = createApi({
  reducerPath: "tasksApi",     // Key in Redux store
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:3001/api",
  }),
  tagTypes: ["Task"],          // Used for cache invalidation

  endpoints: (builder) => ({

    // QUERY — reads data (GET requests)
    getTasks: builder.query<Task[], void>({
      query: () => "/tasks",
      // Transform the response to extract the data array
      transformResponse: (response: { success: boolean; data: Task[] }) => response.data,
      providesTags: ["Task"],  // This query "provides" Task data
    }),

    getTaskById: builder.query<Task, string>({
      query: (id) => `/tasks/${id}`,
      transformResponse: (response: { success: boolean; data: Task }) => response.data,
      providesTags: (result, error, id) => [{ type: "Task", id }],
    }),

    // MUTATION — changes data (POST/PUT/DELETE requests)
    createTask: builder.mutation<Task, CreateTaskDTO>({
      query: (newTask) => ({
        url: "/tasks",
        method: "POST",
        body: newTask,
      }),
      transformResponse: (response: { success: boolean; data: Task }) => response.data,
      invalidatesTags: ["Task"], // After creating, refetch all Tasks
    }),

    updateTask: builder.mutation<Task, UpdateTaskDTO>({
      query: ({ id, ...rest }) => ({
        url: `/tasks/${id}`,
        method: "PUT",
        body: rest,
      }),
      transformResponse: (response: { success: boolean; data: Task }) => response.data,
      invalidatesTags: (result, error, { id }) => [{ type: "Task", id }, "Task"],
    }),

    deleteTask: builder.mutation<void, string>({
      query: (id) => ({
        url: `/tasks/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Task"], // After deleting, refetch all Tasks
    }),
  }),
});

// Auto-generated hooks — named use + endpoint name + Query/Mutation
export const {
  useGetTasksQuery,
  useGetTaskByIdQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = tasksApi;
```

### Cache Invalidation — The Key Concept

**Tags** are how RTK Query knows when to refetch data:

```
useGetTasksQuery()     → "provides" ['Task'] tag
                           → RTK Query caches the response

useCreateTaskMutation() → on success, "invalidates" ['Task'] tag
                           → RTK Query sees the cache is stale
                           → automatically refetches useGetTasksQuery()
                           → board updates without any manual setState!
```

This is the magic of RTK Query — you don't need to manually update UI after mutations. Just define tags, and everything stays in sync.

### Using Mutations in Components

```typescript
const [createTask, { isLoading: isCreating }] = useCreateTaskMutation();

const handleSubmit = async (data: CreateTaskDTO) => {
  try {
    await createTask(data).unwrap(); // .unwrap() throws on error, returns data on success
    dispatch(closeModal());
  } catch (error) {
    console.error("Failed to create task:", error);
  }
};
```

`.unwrap()` is important — without it, the mutation result is always a resolved promise (error info is in `.error` field). With `.unwrap()`, it throws on error so you can use try/catch naturally.

---

## 10. React Hook Form

### Why React Hook Form?

React Hook Form is **uncontrolled by default** with **opt-in controlled** behavior. Most other form libraries re-render the entire form on every keystroke. RHF only re-renders when necessary.

**For this project**: All inputs must be **controlled** (using `Controller`).

### The Pattern

```tsx
// client/src/features/tasks/TaskModal.tsx
import React from "react";
import { useForm, Controller } from "react-hook-form";
import { useDispatch } from "react-redux";
import { useCreateTaskMutation, useUpdateTaskMutation } from "./tasksApi";
import { closeModal } from "./tasksSlice";
import { CreateTaskDTO, Priority, Status } from "../../types/task";

interface TaskFormValues {
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string;
}

export const TaskModal: React.FC = () => {
  const dispatch = useDispatch();
  const [createTask, { isLoading }] = useCreateTaskMutation();

  const {
    control,       // Passed to Controller — connects RHF to inputs
    handleSubmit,  // Wraps your onSubmit — runs validation first
    formState: { errors }, // Validation errors per field
    reset,         // Reset form to default values
  } = useForm<TaskFormValues>({
    defaultValues: {
      title: "",
      description: "",
      priority: "Medium",
      status: "To Do",
      dueDate: "",
    },
  });

  const onSubmit = async (data: TaskFormValues) => {
    await createTask(data).unwrap();
    reset();
    dispatch(closeModal());
  };

  return (
    <div className="modal">
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* CONTROLLED INPUT using Controller */}
        <Controller
          name="title"
          control={control}
          rules={{
            required: "Title is required",
            maxLength: { value: 255, message: "Max 255 characters" },
          }}
          render={({ field }) => (
            <div>
              <label>Title</label>
              {/* field contains: value, onChange, onBlur, name, ref */}
              <input type="text" {...field} />
              {errors.title && <span>{errors.title.message}</span>}
            </div>
          )}
        />

        {/* SELECT — controlled */}
        <Controller
          name="priority"
          control={control}
          rules={{ required: "Priority is required" }}
          render={({ field }) => (
            <div>
              <label>Priority</label>
              <select {...field}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
              {errors.priority && <span>{errors.priority.message}</span>}
            </div>
          )}
        />

        {/* DATE INPUT — controlled */}
        <Controller
          name="dueDate"
          control={control}
          render={({ field }) => (
            <div>
              <label>Due Date</label>
              <input type="date" {...field} />
            </div>
          )}
        />

        <button type="submit" disabled={isLoading}>
          {isLoading ? "Creating..." : "Create Task"}
        </button>
        <button type="button" onClick={() => dispatch(closeModal())}>
          Cancel
        </button>
      </form>
    </div>
  );
};
```

### Controlled vs Uncontrolled

```
Controlled Component:
  React state drives the input value
  <input value={state} onChange={setState} />
  → React always knows the current value

Uncontrolled Component:
  DOM drives the input value
  <input ref={ref} />
  → Read value with ref.current.value when needed

Controller from RHF makes any input CONTROLLED:
  render={({ field }) => <input {...field} />}
  field.value = RHF internal state
  field.onChange = updates RHF internal state
```

---

## 11. Drag and Drop

### Using @hello-pangea/dnd (dnd-kit is also fine)

```bash
npm install @hello-pangea/dnd
npm install -D @types/hello-pangea__dnd
```

### Setup

```tsx
// Wrap TaskBoard with DragDropContext
// Wrap each column with Droppable
// Wrap each card with Draggable

import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

// In TaskBoard:
const [updateTask] = useUpdateTaskMutation();

const handleDragEnd = async (result: DropResult) => {
  const { destination, source, draggableId } = result;

  // Dropped outside a column
  if (!destination) return;

  // Dropped in same position
  if (
    destination.droppableId === source.droppableId &&
    destination.index === source.index
  ) return;

  // draggableId = task id, destination.droppableId = new status
  await updateTask({
    id: draggableId,
    status: destination.droppableId as Status,
  });
};

return (
  <DragDropContext onDragEnd={handleDragEnd}>
    {STATUSES.map((status) => (
      <Droppable droppableId={status} key={status}>
        {(provided) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {tasks
              .filter((t) => t.status === status)
              .map((task, index) => (
                <Draggable key={task.id} draggableId={task.id} index={index}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                    >
                      <TaskCard task={task} />
                    </div>
                  )}
                </Draggable>
              ))}
            {provided.placeholder} {/* Maintains space while dragging */}
          </div>
        )}
      </Droppable>
    ))}
  </DragDropContext>
);
```

---

## 12. Complete Code

### Shared Types (used in both client and server)

```typescript
// client/src/types/task.ts (and mirror in server/src/types/task.ts)

export type Priority = "Low" | "Medium" | "High";
export type Status = "To Do" | "In Progress" | "Done";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string;       // ISO date string "YYYY-MM-DD"
  createdAt: string;     // ISO datetime
  updatedAt: string;     // ISO datetime
}

export type CreateTaskDTO = Omit<Task, "id" | "createdAt" | "updatedAt">;

export type UpdateTaskDTO = Partial<Omit<Task, "id" | "createdAt" | "updatedAt">> & {
  id: string;
};
```

### Server tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Server package.json

```json
{
  "name": "task-board-server",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "migrate": "ts-node src/db/migrate.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.0.0",
    "express": "^4.18.0",
    "pg": "^8.11.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.13",
    "@types/express": "^4.17.17",
    "@types/node": "^20.0.0",
    "@types/pg": "^8.10.0",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.0.0"
  }
}
```

### Client package.json

```json
{
  "name": "task-board-client",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@hello-pangea/dnd": "^16.0.0",
    "@reduxjs/toolkit": "^2.0.0",
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "react-hook-form": "^7.45.0",
    "react-redux": "^9.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "typescript": "^5.0.0",
    "vite": "^5.0.0"
  }
}
```

### Client tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### main.tsx (App entry point)

```tsx
// client/src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { store } from "./app/store";
import { TaskBoard } from "./features/tasks/TaskBoard";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <TaskBoard />
    </Provider>
  </React.StrictMode>
);
```

### .env file (server)

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=taskboard
DB_USER=postgres
DB_PASSWORD=yourpassword
PORT=3001
```

---

## 13. README Template

```markdown
# Task Board

A full-stack task management app built with React, Redux Toolkit, RTK Query, Express, and PostgreSQL.

## Tech Stack

- **Frontend**: React 18 + TypeScript, Redux Toolkit, RTK Query, React Hook Form
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL

## Prerequisites

- Node.js 18+
- PostgreSQL 14+

## Setup

### 1. Clone the repo

git clone <repo-url>
cd task-board

### 2. Setup the database

# Connect to PostgreSQL and create the database
psql -U postgres -c "CREATE DATABASE taskboard;"

### 3. Setup the server

cd server
cp .env.example .env         # Fill in your DB credentials
npm install
npm run migrate              # Creates the tasks table
npm run dev                  # Starts on http://localhost:3001

### 4. Setup the client

cd ../client
npm install
npm run dev                  # Starts on http://localhost:5173

## API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET | /api/tasks | Get all tasks |
| GET | /api/tasks/:id | Get task by id |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |

## Features

- Create, read, update, delete tasks
- Board view grouped by status (To Do / In Progress / Done)
- Drag-and-drop to move tasks between columns
- Priority badges (Low / Medium / High)
- Due date tracking
```

---

## 14. Common Mistakes & How to Avoid Them

### TypeScript

| Mistake | Fix |
|---|---|
| `const data: any = ...` | Define proper interface/type |
| Not typing function parameters | Always annotate params and return type |
| Using `as unknown as X` to cast | Fix the actual type mismatch |
| Optional field without `?` | Use `field?: Type` for optional fields |

### Redux / RTK Query

| Mistake | Fix |
|---|---|
| Mutating state outside Redux | Always use reducers/actions |
| Not calling `.unwrap()` | Use it to catch mutation errors |
| Missing `invalidatesTags` | Add it so cache refreshes after mutations |
| Forgetting `tasksApi.middleware` in store | Always include it for caching to work |
| Using raw `useSelector` | Use typed `useAppSelector` hook |

### React Hook Form

| Mistake | Fix |
|---|---|
| Not using `Controller` for controlled inputs | Wrap every input with `<Controller>` |
| Forgetting `{...field}` spread | Always spread field props onto the input |
| Reading values with `useState` | Let RHF manage form state |
| Not handling validation errors | Check `formState.errors` and show messages |

### API Design

| Mistake | Fix |
|---|---|
| Returning different shapes per endpoint | Always use consistent `{ success, data }` |
| Not handling missing resources | Return 404 with message |
| SQL injection via string concat | Always use parameterized queries `$1, $2` |
| No error handling in routes | Wrap DB calls in try/catch |

---

## 15. Mental Model Summary

### The Flow of Creating a Task

```
1. User fills form (React Hook Form tracks values)
        │
2. User clicks "Create" → handleSubmit runs validation
        │
3. Validation passes → onSubmit called with typed FormValues
        │
4. createTask(data) mutation fires (RTK Query)
        │
5. RTK Query sends POST /api/tasks with body
        │
6. Express router matches POST /api/tasks
        │
7. Handler validates body, runs INSERT SQL
        │
8. PostgreSQL inserts row, returns new task
        │
9. Express responds 201 with { success: true, data: task }
        │
10. RTK Query receives response, invalidates "Task" tag
        │
11. useGetTasksQuery auto-refetches (because tag invalidated)
        │
12. Board re-renders with new task in correct column
        │
13. dispatch(closeModal()) → modal closes
```

### The Redux State Shape

```typescript
{
  // UI state (tasksSlice)
  tasks: {
    isModalOpen: boolean;
    selectedTaskId: string | null;
    activeFilter: Priority | "All";
  },

  // RTK Query cache (tasksApi)
  tasksApi: {
    queries: {
      "getTasks(undefined)": {
        status: "fulfilled",
        data: Task[],
        // ... RTK Query internals
      }
    },
    mutations: { ... },
    // ... more RTK Query internals
  }
}
```

### Key Relationships

```
Types (task.ts) ──────────────────── shared by FE + BE
     │
     ├── Backend uses: Task, CreateTaskDTO, UpdateTaskDTO
     │     └── In SQL queries and Express request/response typing
     │
     └── Frontend uses: Task, CreateTaskDTO, UpdateTaskDTO
           ├── RTK Query endpoint generic types
           ├── React Hook Form generic type
           └── Component prop types
```

---

## Quick Reference Cheatsheet

```typescript
// Read from store
const isOpen = useAppSelector(selectIsModalOpen);

// Dispatch action
const dispatch = useAppDispatch();
dispatch(openModal());

// Query data
const { data, isLoading, isError } = useGetTasksQuery();

// Mutate data
const [createTask, { isLoading }] = useCreateTaskMutation();
await createTask(payload).unwrap();

// Controlled form field
<Controller
  name="fieldName"
  control={control}
  rules={{ required: "Required" }}
  render={({ field }) => <input {...field} />}
/>
```

---

*Built to learn: React + TypeScript + Redux Toolkit + RTK Query + React Hook Form + Node.js + Express + PostgreSQL*
