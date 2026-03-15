import { Request, Response, Router } from "express";
import { FilterQuery, type SortOrder } from "mongoose";
import { TaskModel, type TaskDocument } from "../models/Task";
import {
  ApiResponse,
  CreateTaskDTO,
  ListTasksResult,
  Priority,
  Status,
  Task,
  TaskComment,
  TaskSubtask,
  UpdateTaskDTO,
} from "../types/task";

const router = Router();
const VALID_PRIORITIES: Priority[] = ["Low", "Medium", "High"];
const VALID_STATUSES: Status[] = ["To Do", "In Progress", "Done"];
type SortOption = "newest" | "oldest" | "dueDate" | "priority" | "title";

const isPriority = (value: unknown): value is Priority =>
  typeof value === "string" && VALID_PRIORITIES.includes(value as Priority);

const isStatus = (value: unknown): value is Status =>
  typeof value === "string" && VALID_STATUSES.includes(value as Status);

const normalizeTags = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 10);
};

const normalizeSubtasks = (value: unknown): TaskSubtask[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .map((item, index) => ({
      id:
        typeof item.id === "string" && item.id.trim()
          ? item.id
          : `subtask-${Date.now()}-${index}`,
      title: typeof item.title === "string" ? item.title.trim() : "",
      done: Boolean(item.done),
    }))
    .filter((item) => item.title.length > 0);
};

const normalizeComments = (value: unknown): TaskComment[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .map((item, index) => ({
      id:
        typeof item.id === "string" && item.id.trim()
          ? item.id
          : `comment-${Date.now()}-${index}`,
      text: typeof item.text === "string" ? item.text.trim() : "",
      createdAt:
        typeof item.createdAt === "string" && item.createdAt.trim()
          ? item.createdAt
          : new Date().toISOString(),
    }))
    .filter((item) => item.text.length > 0);
};

const toTask = (document: TaskDocument): Task => ({
  id: document._id.toString(),
  title: document.title,
  description: document.description ?? null,
  priority: document.priority,
  status: document.status,
  dueDate: document.dueDate ? document.dueDate.toISOString().slice(0, 10) : null,
  tags: document.tags ?? [],
  subtasks: (document.subtasks ?? []).map((subtask: TaskSubtask) => ({
    id: subtask.id,
    title: subtask.title,
    done: subtask.done,
  })),
  comments: (document.comments ?? []).map((comment) => ({
    id: comment.id,
    text: comment.text,
    createdAt: new Date(comment.createdAt).toISOString(),
  })),
  createdAt: document.createdAt.toISOString(),
  updatedAt: document.updatedAt.toISOString(),
});

const validateCreatePayload = (payload: CreateTaskDTO): string | null => {
  if (!payload.title?.trim()) {
    return "Title is required";
  }

  if (!isPriority(payload.priority)) {
    return "Priority must be one of Low, Medium, High";
  }

  if (!isStatus(payload.status)) {
    return "Status must be one of To Do, In Progress, Done";
  }

  if (payload.dueDate && Number.isNaN(new Date(payload.dueDate).getTime())) {
    return "dueDate must be a valid date";
  }

  return null;
};

const normalizeCreatePayload = (payload: CreateTaskDTO) => ({
  title: payload.title.trim(),
  description: payload.description?.trim() || null,
  priority: payload.priority,
  status: payload.status,
  dueDate: payload.dueDate ? new Date(payload.dueDate) : null,
  tags: normalizeTags(payload.tags ?? []),
  subtasks: normalizeSubtasks(payload.subtasks ?? []),
  comments: normalizeComments(payload.comments ?? []),
});

const normalizeUpdatePayload = (payload: Omit<UpdateTaskDTO, "id">) => ({
  ...(typeof payload.title === "string" ? { title: payload.title.trim() } : {}),
  ...(payload.description !== undefined
    ? { description: typeof payload.description === "string" ? payload.description.trim() : null }
    : {}),
  ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
  ...(payload.status !== undefined ? { status: payload.status } : {}),
  ...(payload.dueDate !== undefined
    ? { dueDate: payload.dueDate ? new Date(payload.dueDate) : null }
    : {}),
  ...(payload.tags !== undefined ? { tags: normalizeTags(payload.tags) } : {}),
  ...(payload.subtasks !== undefined ? { subtasks: normalizeSubtasks(payload.subtasks) } : {}),
  ...(payload.comments !== undefined ? { comments: normalizeComments(payload.comments) } : {}),
});

const parseNumber = (value: unknown, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.max(min, Math.min(max, Math.floor(parsed)));
};

const getSortSpec = (sort: SortOption): [string, SortOrder][] => {
  if (sort === "oldest") {
    return [["createdAt", 1 as SortOrder]];
  }

  if (sort === "dueDate") {
    return [
      ["dueDate", 1 as SortOrder],
      ["createdAt", -1 as SortOrder],
    ];
  }

  if (sort === "priority") {
    return [
      ["priority", 1 as SortOrder],
      ["createdAt", -1 as SortOrder],
    ];
  }

  if (sort === "title") {
    return [["title", 1 as SortOrder]];
  }

  return [["createdAt", -1 as SortOrder]];
};

router.get("/", async (req: Request, res: Response<ApiResponse<ListTasksResult>>) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const priority = isPriority(req.query.priority) ? req.query.priority : undefined;
  const status = isStatus(req.query.status) ? req.query.status : undefined;
  const sort =
    typeof req.query.sort === "string" &&
    ["newest", "oldest", "dueDate", "priority", "title"].includes(req.query.sort)
      ? (req.query.sort as SortOption)
      : "newest";
  const page = parseNumber(req.query.page, 1, 1, 10000);
  const limit = parseNumber(req.query.limit, 50, 1, 200);

  const filter: FilterQuery<TaskDocument> = {};

  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: pattern }, { description: pattern }, { tags: pattern }];
  }

  if (priority) {
    filter.priority = priority;
  }

  if (status) {
    filter.status = status;
  }

  try {
    const [items, total] = await Promise.all([
      TaskModel.find(filter)
        .sort(getSortSpec(sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<TaskDocument[]>(),
      TaskModel.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items: items.map((item: TaskDocument) => toTask(item)),
        total,
        page,
        limit,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch tasks" });
  }
});

router.get("/:id", async (req: Request<{ id: string }>, res: Response<ApiResponse<Task>>) => {
  try {
    const task = await TaskModel.findById(req.params.id).lean<TaskDocument | null>();

    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.json({ success: true, data: toTask(task) });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch task" });
  }
});

router.post("/", async (req: Request<{}, {}, CreateTaskDTO>, res: Response<ApiResponse<Task>>) => {
  const validationError = validateCreatePayload(req.body);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  try {
    const task = await TaskModel.create(normalizeCreatePayload(req.body));
    res.status(201).json({ success: true, data: toTask(task.toObject() as TaskDocument) });
  } catch {
    res.status(500).json({ success: false, message: "Failed to create task" });
  }
});

router.put("/:id", async (req: Request<{ id: string }, {}, UpdateTaskDTO>, res: Response<ApiResponse<Task>>) => {
  const payload = normalizeUpdatePayload(req.body);

  if (payload.priority !== undefined && !isPriority(payload.priority)) {
    return res.status(400).json({ success: false, message: "Invalid priority" });
  }

  if (payload.status !== undefined && !isStatus(payload.status)) {
    return res.status(400).json({ success: false, message: "Invalid status" });
  }

  if (payload.title !== undefined && !payload.title) {
    return res.status(400).json({ success: false, message: "Title cannot be empty" });
  }

  if (payload.dueDate instanceof Date && Number.isNaN(payload.dueDate.getTime())) {
    return res.status(400).json({ success: false, message: "Invalid dueDate" });
  }

  try {
    const task = await TaskModel.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    }).lean<TaskDocument | null>();

    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.json({ success: true, data: toTask(task) });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update task" });
  }
});

router.delete("/:id", async (req: Request<{ id: string }>, res: Response<ApiResponse<{ id: string }>>) => {
  try {
    const task = await TaskModel.findByIdAndDelete(req.params.id).lean<TaskDocument | null>();

    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.json({ success: true, data: { id: req.params.id } });
  } catch {
    res.status(500).json({ success: false, message: "Failed to delete task" });
  }
});

export default router;
