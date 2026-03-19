import type { FC } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import type { Task, Status } from "../../types/task";
import { TaskCard } from "./TaskCard";

interface TaskColumnProps {
  status: Status;
  tasks: Task[];
  selectedTaskIds: Set<string>;
  onToggleTaskSelection: (id: string, checked: boolean) => void;
  onDeleteSuccess: () => void;
  onDeleteError: () => void;
  onTaskUpdateSuccess: (message: string) => void;
  onTaskUpdateError: (message: string) => void;
}

export const TaskColumn: FC<TaskColumnProps> = ({
  status,
  tasks,
  selectedTaskIds,
  onToggleTaskSelection,
  onDeleteSuccess,
  onDeleteError,
  onTaskUpdateSuccess,
  onTaskUpdateError,
}) => {
  return (
    <section className="task-column">
      <header className="task-column-header">
        <h2>{status}</h2>
        <span>{tasks.length}</span>
      </header>

      <Droppable droppableId={status}>
        {(provided) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="task-column-content"
          >
            {tasks.map((task, index) => (
              <Draggable draggableId={task.id} index={index} key={task.id}>
                {(dragProvided) => (
                  <div
                    ref={dragProvided.innerRef}
                    {...dragProvided.draggableProps}
                    {...dragProvided.dragHandleProps}
                    className="draggable-item"
                  >
                    <TaskCard
                      task={task}
                      isSelected={selectedTaskIds.has(task.id)}
                      onSelectionChange={(checked) => onToggleTaskSelection(task.id, checked)}
                      onDeleteSuccess={onDeleteSuccess}
                      onDeleteError={onDeleteError}
                      onTaskUpdateSuccess={onTaskUpdateSuccess}
                      onTaskUpdateError={onTaskUpdateError}
                    />
                  </div>
                )}
              </Draggable>
            ))}
            {!tasks.length ? (
              <div className="column-empty">Drop tasks here</div>
            ) : null}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </section>
  );
};
