import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  ApiResponse,
  CreateTaskDTO,
  ListTasksResult,
  Priority,
  Status,
  Task,
  UpdateTaskDTO,
} from "../../types/task";

const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

export interface GetTasksParams {
  search?: string;
  priority?: Priority | "All";
  status?: Status | "All";
  sort?: "newest" | "oldest" | "dueDate" | "priority" | "title";
  page?: number;
  limit?: number;
}

const buildTaskQuery = (params?: GetTasksParams) => {
  if (!params) {
    return "/tasks";
  }

  const query = new URLSearchParams();

  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }

  if (params.priority && params.priority !== "All") {
    query.set("priority", params.priority);
  }

  if (params.status && params.status !== "All") {
    query.set("status", params.status);
  }

  if (params.sort) {
    query.set("sort", params.sort);
  }

  if (params.page) {
    query.set("page", String(params.page));
  }

  if (params.limit) {
    query.set("limit", String(params.limit));
  }

  const qs = query.toString();
  return qs ? `/tasks?${qs}` : "/tasks";
};

export const tasksApi = createApi({
  reducerPath: "tasksApi",
  baseQuery: fetchBaseQuery({ baseUrl }),
  tagTypes: ["Task"],
  endpoints: (builder) => ({
    getTasks: builder.query<ListTasksResult, GetTasksParams | undefined>({
      query: (params) => buildTaskQuery(params),
      transformResponse: (response: ApiResponse<ListTasksResult>) => response.data,
      providesTags: ["Task"],
    }),
    getTaskById: builder.query<Task, string>({
      query: (id) => `/tasks/${id}`,
      transformResponse: (response: ApiResponse<Task>) => response.data,
      providesTags: (_result, _error, id) => [{ type: "Task", id }],
    }),
    createTask: builder.mutation<Task, CreateTaskDTO>({
      query: (newTask) => ({
        url: "/tasks",
        method: "POST",
        body: newTask,
      }),
      transformResponse: (response: ApiResponse<Task>) => response.data,
      async onQueryStarted(newTask, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          tasksApi.util.updateQueryData("getTasks", undefined, (draft) => {
            draft.items.unshift({
              id: `temp-${Date.now()}`,
              title: newTask.title,
              description: newTask.description ?? null,
              priority: newTask.priority,
              status: newTask.status,
              dueDate: newTask.dueDate ?? null,
              tags: newTask.tags ?? [],
              subtasks: newTask.subtasks ?? [],
              comments: newTask.comments ?? [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
            draft.total += 1;
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ["Task"],
    }),
    updateTask: builder.mutation<Task, UpdateTaskDTO>({
      query: ({ id, ...rest }) => ({
        url: `/tasks/${id}`,
        method: "PUT",
        body: rest,
      }),
      transformResponse: (response: ApiResponse<Task>) => response.data,
      async onQueryStarted({ id, ...rest }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          tasksApi.util.updateQueryData("getTasks", undefined, (draft) => {
            const task = draft.items.find((item) => item.id === id);
            if (!task) {
              return;
            }

            Object.assign(task, rest, { updatedAt: new Date().toISOString() });
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: (_result, _error, { id }) => [{ type: "Task", id }, "Task"],
    }),
    deleteTask: builder.mutation<void, string>({
      query: (id) => ({
        url: `/tasks/${id}`,
        method: "DELETE",
      }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          tasksApi.util.updateQueryData("getTasks", undefined, (draft) => {
            const previous = draft.items.length;
            draft.items = draft.items.filter((item) => item.id !== id);
            draft.total = Math.max(0, draft.total - (previous - draft.items.length));
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ["Task"],
    }),
  }),
});

export const {
  useGetTasksQuery,
  useGetTaskByIdQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = tasksApi;
