import { useMemo, useState, type FC } from "react";
import { useAppDispatch } from "../../app/hooks";
import type { Task } from "../../types/task";
import { useDeleteTaskMutation, useUpdateTaskMutation } from "./tasksApi";
import { openModal, setSelectedTaskId } from "./tasksSlice";

interface TaskCardProps {
  task: Task;
  isSelected: boolean;
  onSelectionChange: (checked: boolean) => void;
  onDeleteSuccess: () => void;
  onDeleteError: () => void;
  onTaskUpdateSuccess: (message: string) => void;
  onTaskUpdateError: (message: string) => void;
}

const priorityClassMap: Record<Task["priority"], string> = {
  Low: "priority-low",
  Medium: "priority-medium",
  High: "priority-high",
};

const getDueMeta = (task: Task) => {
  if (!task.dueDate) {
    return { label: "No due date", overdue: false };
  }

  const due = new Date(task.dueDate);
  const today = new Date();
  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const dayDiff = Math.round((due.getTime() - today.getTime()) / 86400000);

  if (dayDiff < 0 && task.status !== "Done") {
    return { label: `Overdue by ${Math.abs(dayDiff)} day(s)`, overdue: true };
  }

  if (dayDiff === 0) {
    return { label: "Due today", overdue: false };
  }

  return { label: `Due in ${dayDiff} day(s)`, overdue: false };
};

export const TaskCard: FC<TaskCardProps> = ({
  task,
  isSelected,
  onSelectionChange,
  onDeleteSuccess,
  onDeleteError,
  onTaskUpdateSuccess,
  onTaskUpdateError,
}) => {
  const dispatch = useAppDispatch();
  const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
  const dueMeta = getDueMeta(task);
  const [showDetails, setShowDetails] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const completedSubtasks = useMemo(
    () => task.subtasks.filter((subtask) => subtask.done).length,
    [task.subtasks],
  );

  const handleEdit = () => {
    dispatch(setSelectedTaskId(task.id));
    dispatch(openModal());
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this task?")) {
      return;
    }

    try {
      await deleteTask(task.id).unwrap();
      onDeleteSuccess();
    } catch {
      onDeleteError();
    }
  };

  const toggleSubtask = async (subtaskId: string) => {
    const nextSubtasks = task.subtasks.map((subtask) =>
      subtask.id === subtaskId ? { ...subtask, done: !subtask.done } : subtask,
    );

    try {
      await updateTask({ id: task.id, subtasks: nextSubtasks }).unwrap();
      onTaskUpdateSuccess("Subtask updated.");
    } catch {
      onTaskUpdateError("Could not update subtask.");
    }
  };

  const addComment = async () => {
    const text = commentInput.trim();
    if (!text) {
      return;
    }

    const nextComments = [
      ...task.comments,
      {
        id: `comment-${Date.now()}`,
        text,
        createdAt: new Date().toISOString(),
      },
    ];

    try {
      await updateTask({ id: task.id, comments: nextComments }).unwrap();
      setCommentInput("");
      onTaskUpdateSuccess("Comment added.");
    } catch {
      onTaskUpdateError("Could not add comment.");
    }
  };

  return (
    <article className="task-card">
      <header className="task-card-header">
        <div className="task-card-title-row">
          <label
            className="task-card-select"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(event) => onSelectionChange(event.target.checked)}
              aria-label={`Select task ${task.title}`}
            />
          </label>
          <h3>{task.title}</h3>
        </div>
        <span className={`priority-badge ${priorityClassMap[task.priority]}`}>
          {task.priority}
        </span>
      </header>

      {task.description ? <p>{task.description}</p> : null}

      {task.tags.length ? (
        <div className="tag-list">
          {task.tags.map((tag) => (
            <span key={tag} className="tag-item">
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <p className={`due-date ${dueMeta.overdue ? "due-overdue" : ""}`}>{dueMeta.label}</p>

      {task.dueDate ? (
        <p className="due-date-absolute">{new Date(task.dueDate).toLocaleDateString()}</p>
      ) : null}

      <p className="meta-line">
        {task.subtasks.length
          ? `Checklist: ${completedSubtasks}/${task.subtasks.length}`
          : "Checklist: None"}
        {" • "}
        {task.comments.length} comment{task.comments.length === 1 ? "" : "s"}
      </p>

      <div className="task-card-actions">
        <button type="button" onClick={() => setShowDetails((prev) => !prev)}>
          {showDetails ? "Hide" : "Details"}
        </button>
        <button type="button" onClick={handleEdit}>
          Edit
        </button>
        <button type="button" onClick={handleDelete} disabled={isDeleting || isUpdating}>
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>

      {showDetails ? (
        <div className="task-details">
          {task.subtasks.length ? (
            <div className="subtask-list">
              {task.subtasks.map((subtask) => (
                <label key={subtask.id} className="subtask-item">
                  <input
                    type="checkbox"
                    checked={subtask.done}
                    onChange={() => void toggleSubtask(subtask.id)}
                    disabled={isUpdating}
                  />
                  <span>{subtask.title}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="muted-text">No subtasks</p>
          )}

          <div className="comment-box">
            <input
              type="text"
              value={commentInput}
              onChange={(event) => setCommentInput(event.target.value)}
              placeholder="Write a comment"
            />
            <button type="button" onClick={() => void addComment()} disabled={isUpdating}>
              Add
            </button>
          </div>

          {task.comments.length ? (
            <ul className="comment-list">
              {task.comments.slice(-3).reverse().map((comment) => (
                <li key={comment.id}>
                  <p>{comment.text}</p>
                  <small>{new Date(comment.createdAt).toLocaleString()}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">No comments yet</p>
          )}
        </div>
      ) : null}
    </article>
  );
};
