import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
} from "react";
import { DragDropContext, type DropResult } from "@hello-pangea/dnd";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { Priority, Status, Task } from "../../types/task";
import { useGetTasksQuery, useUpdateTaskMutation } from "./tasksApi";
import { TaskColumn } from "./TaskColumn";
import { TaskModal } from "./TaskModal";
import {
  openModal,
  selectActiveFilter,
  setActiveFilter,
  setSelectedTaskId,
} from "./tasksSlice";

const STATUSES: Status[] = ["To Do", "In Progress", "Done"];
const FILTERS: Array<Priority | "All"> = ["All", "Low", "Medium", "High"];
const STATUS_FILTERS: Array<Status | "All"> = ["All", "To Do", "In Progress", "Done"];
type SortOption = "Newest" | "Due Date" | "Priority" | "Title";
const SORTS: SortOption[] = ["Newest", "Due Date", "Priority", "Title"];

const PRIORITY_WEIGHT: Record<Priority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

const normalize = (value: string) => value.trim().toLowerCase();

const bySortOption = (a: Task, b: Task, sortBy: SortOption) => {
  if (sortBy === "Title") {
    return a.title.localeCompare(b.title);
  }

  if (sortBy === "Priority") {
    return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
  }

  if (sortBy === "Due Date") {
    const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
    const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
    return aDue - bDue;
  }

  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
};

const groupTasks = (
  tasks: Task[],
  statusFilter: Status | "All",
  filter: Priority | "All",
  searchTerm: string,
  sortBy: SortOption,
) => {
  const normalizedSearch = normalize(searchTerm);

  const filtered = tasks
    .filter((task) => (statusFilter === "All" ? true : task.status === statusFilter))
    .filter((task) => (filter === "All" ? true : task.priority === filter))
    .filter((task) => {
      if (!normalizedSearch) {
        return true;
      }

      const haystack = `${task.title} ${task.description ?? ""} ${task.priority} ${task.status} ${(task.tags ?? []).join(" ")}`;
      return normalize(haystack).includes(normalizedSearch);
    });

  const sorted = [...filtered].sort((a, b) => bySortOption(a, b, sortBy));

  return {
    all: sorted,
    grouped: STATUSES.reduce<Record<Status, Task[]>>(
      (acc, status) => {
        acc[status] = sorted.filter((task) => task.status === status);
        return acc;
      },
      { "To Do": [], "In Progress": [], Done: [] },
    ),
  };
};

interface PendingMove {
  id: string;
  from: Status;
  to: Status;
}

const PAGE_SIZE = 12;

export const TaskBoard: FC = () => {
  const dispatch = useAppDispatch();
  const activeFilter = useAppSelector(selectActiveFilter);
  const { data, isLoading, isError, refetch } = useGetTasksQuery(undefined);
  const [updateTask] = useUpdateTaskMutation();

  const tasks = data?.items ?? [];
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "All">("All");
  const [sortBy, setSortBy] = useState<SortOption>("Newest");
  const [feedback, setFeedback] = useState<string>("");
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<Status>("To Do");
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [page, setPage] = useState(1);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("task-board-theme");
    return saved === "dark" ? "dark" : "light";
  });
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!feedback) {
      return;
    }

    const timer = window.setTimeout(() => {
      setFeedback("");
      setPendingMove(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("task-board-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (event.key === "/") {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (inField) {
        return;
      }

      if (event.key.toLowerCase() === "n") {
        dispatch(setSelectedTaskId(null));
        dispatch(openModal());
      }

      if (event.key.toLowerCase() === "d") {
        setTheme((prev) => (prev === "light" ? "dark" : "light"));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, activeFilter, statusFilter, sortBy]);

  const openCreateModal = () => {
    dispatch(setSelectedTaskId(null));
    dispatch(openModal());
  };

  const processed = useMemo(
    () => groupTasks(tasks, statusFilter, activeFilter, searchTerm, sortBy),
    [tasks, statusFilter, activeFilter, searchTerm, sortBy],
  );

  const pagedTasks = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return processed.all.slice(start, start + PAGE_SIZE);
  }, [page, processed.all]);

  const groupedPaged = useMemo(
    () =>
      STATUSES.reduce<Record<Status, Task[]>>(
        (acc, status) => {
          acc[status] = pagedTasks.filter((task) => task.status === status);
          return acc;
        },
        { "To Do": [], "In Progress": [], Done: [] },
      ),
    [pagedTasks],
  );

  const visibleTaskIds = useMemo(() => pagedTasks.map((task) => task.id), [pagedTasks]);

  const selectedVisibleCount = useMemo(() => {
    return visibleTaskIds.filter((id) => selectedTaskIds.has(id)).length;
  }, [visibleTaskIds, selectedTaskIds]);

  const allVisibleSelected =
    visibleTaskIds.length > 0 && selectedVisibleCount === visibleTaskIds.length;
  const hasSelection = selectedTaskIds.size > 0;

  const totalCount = processed.all.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const completedCount = processed.all.filter((task) => task.status === "Done").length;
  const overdueCount = processed.all.filter(
    (task) => task.dueDate && task.status !== "Done" && new Date(task.dueDate) < new Date(),
  ).length;

  useEffect(() => {
    const availableIds = new Set(processed.all.map((task) => task.id));

    setSelectedTaskIds((prev) => {
      const next = new Set<string>();

      prev.forEach((id) => {
        if (availableIds.has(id)) {
          next.add(id);
        }
      });

      return next;
    });
  }, [processed.all]);

  const onTaskMutationSuccess = (message: string) => {
    setFeedback(message);
  };

  const onTaskMutationFailure = (message: string) => {
    setFeedback(message);
  };

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) {
      return;
    }

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const from = source.droppableId as Status;
    const to = destination.droppableId as Status;

    try {
      await updateTask({
        id: draggableId,
        status: to,
      }).unwrap();
      setPendingMove({ id: draggableId, from, to });
      setFeedback("Task moved. Undo available.");
    } catch {
      setFeedback("Could not move task. Please retry.");
    }
  };

  const undoMove = async () => {
    if (!pendingMove) {
      return;
    }

    try {
      await updateTask({ id: pendingMove.id, status: pendingMove.from }).unwrap();
      setFeedback("Move undone.");
    } catch {
      setFeedback("Undo failed.");
    } finally {
      setPendingMove(null);
    }
  };

  const toggleTaskSelection = (id: string, checked: boolean) => {
    setSelectedTaskIds((prev) => {
      const next = new Set(prev);

      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });
  };

  const toggleSelectAllVisible = (checked: boolean) => {
    setSelectedTaskIds((prev) => {
      const next = new Set(prev);

      visibleTaskIds.forEach((id) => {
        if (checked) {
          next.add(id);
        } else {
          next.delete(id);
        }
      });

      return next;
    });
  };

  const clearSelection = () => {
    setSelectedTaskIds(new Set());
  };

  const applyBulkStatus = async () => {
    if (!selectedTaskIds.size) {
      return;
    }

    const ids = Array.from(selectedTaskIds);
    let successCount = 0;
    let failCount = 0;

    setIsBulkUpdating(true);

    for (const id of ids) {
      try {
        await updateTask({ id, status: bulkStatus }).unwrap();
        successCount += 1;
      } catch {
        failCount += 1;
      }
    }

    setIsBulkUpdating(false);

    if (successCount > 0 && failCount === 0) {
      setFeedback(`Updated ${successCount} task(s) to ${bulkStatus}.`);
      setSelectedTaskIds(new Set());
      return;
    }

    if (successCount > 0 && failCount > 0) {
      setFeedback(`Updated ${successCount} task(s). ${failCount} failed.`);
      return;
    }

    setFeedback("Could not update selected tasks.");
  };

  if (isLoading) {
    return (
      <main className="task-board">
        <div className="loading-state">
          <p>Loading tasks...</p>
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="task-board">
        <p>Failed to load tasks.</p>
        <button onClick={() => refetch()} type="button">
          Retry
        </button>
      </main>
    );
  }

  return (
    <main className="task-board">
      <header className="task-board-header">
        <div>
          <h1>Task Board</h1>
          <p className="subtitle">Plan, prioritize, and ship with clarity.</p>
          <p className="shortcut-hint">Shortcuts: N new task • / search • D dark mode</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
          >
            {theme === "light" ? "🌙 Dark" : "☀️ Light"}
          </button>
          <button type="button" className="primary-btn" onClick={openCreateModal}>
            + Add Task
          </button>
        </div>
      </header>

      <section className="board-summary" aria-label="Task summary">
        <article>
          <span>Total (filtered)</span>
          <strong>{totalCount}</strong>
        </article>
        <article>
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </article>
        <article>
          <span>Overdue</span>
          <strong>{overdueCount}</strong>
        </article>
      </section>

      <section className="task-board-controls">
        <label htmlFor="task-search" className="sr-only">
          Search tasks
        </label>
        <input
          id="task-search"
          ref={searchInputRef}
          placeholder="Search title, description, tags..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <label htmlFor="priority-filter" className="sr-only">
          Filter tasks by priority
        </label>
        <select
          id="priority-filter"
          value={activeFilter}
          onChange={(event) =>
            dispatch(setActiveFilter(event.target.value as Priority | "All"))
          }
        >
          {FILTERS.map((filter) => (
            <option key={filter} value={filter}>
              {filter === "All" ? "All Priorities" : filter}
            </option>
          ))}
        </select>

        <label htmlFor="status-filter" className="sr-only">
          Filter tasks by status
        </label>
        <select
          id="status-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as Status | "All")}
        >
          {STATUS_FILTERS.map((status) => (
            <option key={status} value={status}>
              {status === "All" ? "All Statuses" : status}
            </option>
          ))}
        </select>

        <label htmlFor="sort-by" className="sr-only">
          Sort tasks
        </label>
        <select
          id="sort-by"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value as SortOption)}
        >
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              Sort: {sort}
            </option>
          ))}
        </select>

        {searchTerm ? (
          <button type="button" onClick={() => setSearchTerm("")} className="ghost-btn">
            Clear
          </button>
        ) : null}
      </section>

      <section className="bulk-actions" aria-label="Bulk task actions">
        <label className="bulk-select">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={(event) => toggleSelectAllVisible(event.target.checked)}
            disabled={!visibleTaskIds.length || isBulkUpdating}
          />
          Select page ({selectedVisibleCount}/{visibleTaskIds.length})
        </label>

        <span className="bulk-count">{selectedTaskIds.size} selected</span>

        <label htmlFor="bulk-status" className="sr-only">
          Bulk status
        </label>
        <select
          id="bulk-status"
          value={bulkStatus}
          onChange={(event) => setBulkStatus(event.target.value as Status)}
          disabled={!hasSelection || isBulkUpdating}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              Move to: {status}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="primary-btn"
          onClick={() => void applyBulkStatus()}
          disabled={!hasSelection || isBulkUpdating}
        >
          {isBulkUpdating ? "Updating..." : "Update Selected"}
        </button>

        <button
          type="button"
          className="ghost-btn"
          onClick={clearSelection}
          disabled={!hasSelection || isBulkUpdating}
        >
          Clear
        </button>
      </section>

      {feedback ? (
        <p className="feedback-banner">
          {feedback}
          {pendingMove ? (
            <button type="button" className="link-btn" onClick={() => void undoMove()}>
              Undo
            </button>
          ) : null}
        </p>
      ) : null}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="board-grid">
          {STATUSES.map((status) => (
            <TaskColumn
              key={status}
              status={status}
              tasks={groupedPaged[status]}
              selectedTaskIds={selectedTaskIds}
              onToggleTaskSelection={toggleTaskSelection}
              onDeleteSuccess={() => onTaskMutationSuccess("Task deleted.")}
              onDeleteError={() => onTaskMutationFailure("Delete failed. Please retry.")}
              onTaskUpdateSuccess={onTaskMutationSuccess}
              onTaskUpdateError={onTaskMutationFailure}
            />
          ))}
        </div>
      </DragDropContext>

      {totalCount > PAGE_SIZE ? (
        <div className="pager">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
            Previous
          </button>
          <span>
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      ) : null}

      <TaskModal
        onSaveSuccess={(mode) =>
          onTaskMutationSuccess(
            mode === "create" ? "Task created successfully." : "Task updated successfully.",
          )
        }
        onSaveError={() => onTaskMutationFailure("Save failed. Please retry.")}
      />

      {!totalCount ? (
        <section className="empty-state">
          <h2>No tasks match your filters</h2>
          <p>Try clearing filters or create a new task.</p>
          <button type="button" className="primary-btn" onClick={openCreateModal}>
            Create Task
          </button>
        </section>
      ) : null}
    </main>
  );
};
