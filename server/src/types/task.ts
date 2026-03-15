export type Priority = "Low" | "Medium" | "High";
export type Status = "To Do" | "In Progress" | "Done";

export interface TaskComment {
  id: string;
  text: string;
  createdAt: string;
}

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: Priority;
  status: Status;
  dueDate: string | null;
  tags: string[];
  subtasks: TaskSubtask[];
  comments: TaskComment[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskDTO {
  title: string;
  description?: string | null;
  priority: Priority;
  status: Status;
  dueDate?: string | null;
  tags?: string[];
  subtasks?: TaskSubtask[];
  comments?: TaskComment[];
}

export type UpdateTaskDTO = Partial<CreateTaskDTO> & { id: string };

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface ListTasksResult {
  items: Task[];
  total: number;
  page: number;
  limit: number;
}
