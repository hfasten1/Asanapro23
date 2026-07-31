import { Task } from "../types";
import { useUpdateTask } from "../api/queries";
import { useTaskPanel } from "../context/TaskPanelContext";
import Avatar from "./Avatar";
import PriorityBadge from "./PriorityBadge";
import DueDateBadge from "./DueDateBadge";

export default function TaskRow({ task }: { task: Task }) {
  const update = useUpdateTask(task.id);
  const { openTask } = useTaskPanel();

  return (
    <div
      onClick={() => openTask(task.id)}
      className="group flex items-center gap-3 px-3 py-2 border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
    >
      <input
        type="checkbox"
        checked={task.completed}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => update.mutate({ completed: e.target.checked })}
        className="w-4 h-4 accent-green-600 flex-shrink-0"
      />
      <span className={`flex-1 text-sm truncate ${task.completed ? "line-through text-gray-400" : "text-gray-800"}`}>
        {task.name}
      </span>
      {task.tags.length > 0 && (
        <div className="hidden sm:flex gap-1">
          {task.tags.slice(0, 3).map((t) => (
            <span key={t.id} style={{ backgroundColor: t.color + "22", color: t.color }} className="text-[10px] px-1.5 py-0.5 rounded">
              {t.name}
            </span>
          ))}
        </div>
      )}
      {task._count.subtasks > 0 && (
        <span className="text-[11px] text-gray-400 flex-shrink-0">
          {task.subtasks.filter((s) => s.completed).length}/{task._count.subtasks}
        </span>
      )}
      <PriorityBadge priority={task.priority} />
      <DueDateBadge dueDate={task.dueDate} completed={task.completed} />
      <div className="w-6 flex-shrink-0">
        <Avatar user={task.assignee} size={24} />
      </div>
    </div>
  );
}
