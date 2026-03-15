import { useEffect, useState, type FC } from "react";
import { Controller, useForm } from "react-hook-form";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { CreateTaskDTO, Priority, Status, Task } from "../../types/task";
import {
  useCreateTaskMutation,
  useGetTaskByIdQuery,
  useUpdateTaskMutation,
} from "./tasksApi";
import {
  closeModal,
  selectIsModalOpen,
  selectSelectedTaskId,
} from "./tasksSlice";

interface TaskFormValues {
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string;
  tagsInput: string;
  subtasksInput: string;
}

const defaultValues: TaskFormValues = {
  title: "",
  description: "",
  priority: "Medium",
  status: "To Do",
  dueDate: "",
  tagsInput: "",
  subtasksInput: "",
};

const mapTaskToForm = (task: Task): TaskFormValues => ({
  title: task.title,
  description: task.description ?? "",
  priority: task.priority,
  status: task.status,
  dueDate: task.dueDate ?? "",
  tagsInput: task.tags.join(", "),
  subtasksInput: task.subtasks.map((subtask) => subtask.title).join("\n"),
});

interface TaskModalProps {
  onSaveSuccess: (mode: "create" | "edit") => void;
  onSaveError: () => void;
}

export const TaskModal: FC<TaskModalProps> = ({ onSaveSuccess, onSaveError }) => {
  const dispatch = useAppDispatch();
  const isModalOpen = useAppSelector(selectIsModalOpen);
  const selectedTaskId = useAppSelector(selectSelectedTaskId);
  const isEditMode = Boolean(selectedTaskId);
  const [submitError, setSubmitError] = useState<string>("");

  const {
    data: selectedTask,
    isFetching: isFetchingTask,
    isError: selectedTaskError,
  } = useGetTaskByIdQuery(selectedTaskId ?? "", {
    skip: !selectedTaskId,
  });

  const [createTask, { isLoading: isCreating }] = useCreateTaskMutation();
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    defaultValues,
  });

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    if (selectedTask) {
      reset(mapTaskToForm(selectedTask));
      return;
    }

    if (!isEditMode) {
      reset(defaultValues);
    }
  }, [isModalOpen, isEditMode, reset, selectedTask]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const close = () => {
    setSubmitError("");
    reset(defaultValues);
    dispatch(closeModal());
  };

  const onSubmit = async (values: TaskFormValues) => {
    const tags = values.tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const existingDoneMap = new Map(
      (selectedTask?.subtasks ?? []).map((subtask) => [subtask.title, subtask.done]),
    );

    const subtasks = values.subtasksInput
      .split("\n")
      .map((title) => title.trim())
      .filter(Boolean)
      .map((title, index) => ({
        id: `subtask-${Date.now()}-${index}`,
        title,
        done: existingDoneMap.get(title) ?? false,
      }));

    const payload: CreateTaskDTO = {
      title: values.title,
      description: values.description || null,
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate || null,
      tags,
      subtasks,
    };

    try {
      if (selectedTaskId) {
        await updateTask({ id: selectedTaskId, ...payload }).unwrap();
        onSaveSuccess("edit");
      } else {
        await createTask(payload).unwrap();
        onSaveSuccess("create");
      }

      close();
    } catch {
      setSubmitError("Could not save task. Please check your input and retry.");
      onSaveError();
    }
  };

  if (!isModalOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <div className="modal-card" onMouseDown={(event) => event.stopPropagation()}>
        <h2>{isEditMode ? "Edit Task" : "Create Task"}</h2>

        {selectedTaskError ? (
          <p className="error-text">Failed to load selected task.</p>
        ) : null}

        {submitError ? <p className="error-text">{submitError}</p> : null}

        {isFetchingTask && isEditMode ? (
          <p>Loading task...</p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="task-form">
            <label>
              Title
              <Controller
                name="title"
                control={control}
                rules={{
                  required: "Title is required",
                  minLength: { value: 3, message: "At least 3 characters" },
                  maxLength: { value: 255, message: "Max 255 characters" },
                }}
                render={({ field }) => <input type="text" {...field} />}
              />
              {errors.title ? <span className="error-text">{errors.title.message}</span> : null}
            </label>

            <label>
              Description
              <Controller
                name="description"
                control={control}
                rules={{
                  maxLength: { value: 500, message: "Max 500 characters" },
                }}
                render={({ field }) => <textarea rows={4} {...field} />}
              />
              {errors.description ? (
                <span className="error-text">{errors.description.message}</span>
              ) : null}
            </label>

            <label>
              Priority
              <Controller
                name="priority"
                control={control}
                rules={{ required: "Priority is required" }}
                render={({ field }) => (
                  <select {...field}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                )}
              />
            </label>

            <label>
              Status
              <Controller
                name="status"
                control={control}
                rules={{ required: "Status is required" }}
                render={({ field }) => (
                  <select {...field}>
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Done">Done</option>
                  </select>
                )}
              />
            </label>

            <label>
              Due Date
              <Controller
                name="dueDate"
                control={control}
                render={({ field }) => <input type="date" {...field} />}
              />
            </label>

            <label>
              Tags (comma separated)
              <Controller
                name="tagsInput"
                control={control}
                render={({ field }) => <input type="text" placeholder="frontend, urgent" {...field} />}
              />
            </label>

            <label>
              Subtasks (one per line)
              <Controller
                name="subtasksInput"
                control={control}
                render={({ field }) => <textarea rows={4} placeholder="Design wireframe&#10;Implement API" {...field} />}
              />
            </label>

            <div className="modal-actions">
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button type="submit" disabled={isCreating || isUpdating}>
                {isCreating || isUpdating
                  ? "Saving..."
                  : isEditMode
                    ? "Update Task"
                    : "Create Task"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
