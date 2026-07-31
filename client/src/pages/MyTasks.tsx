import { useMemo } from "react";
import { isPast, isToday } from "date-fns";
import { useAuth } from "../context/AuthContext";
import { useTasks } from "../api/queries";
import TaskRow from "../components/TaskRow";
import { Task } from "../types";

function Group({ title, tasks }: { title: string; tasks: Task[] }) {
  if (tasks.length === 0) return null;
  return (
    <div className="mb-4">
      <div className="px-3 py-1.5 bg-gray-50 border-y">
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          {title} ({tasks.length})
        </span>
      </div>
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} />
      ))}
    </div>
  );
}

export default function MyTasks() {
  const { activeWorkspaceId } = useAuth();
  const { data: tasks } = useTasks({ assigneeId: "me", workspaceId: activeWorkspaceId || undefined });

  const groups = useMemo(() => {
    const active = (tasks || []).filter((t) => !t.completed && !t.parentTaskId);
    const completed = (tasks || []).filter((t) => t.completed && !t.parentTaskId);
    const overdue = active.filter((t) => t.dueDate && isPast(new Date(t.dueDate)) && !isToday(new Date(t.dueDate)));
    const today = active.filter((t) => t.dueDate && isToday(new Date(t.dueDate)));
    const upcoming = active.filter((t) => t.dueDate && !overdue.includes(t) && !today.includes(t));
    const noDate = active.filter((t) => !t.dueDate);
    return { overdue, today, upcoming, noDate, completed };
  }, [tasks]);

  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-xl font-semibold px-3 mb-4">My tasks</h1>
      {!tasks && <p className="px-3 text-gray-400">Loading…</p>}
      {tasks && (
        <>
          <Group title="Overdue" tasks={groups.overdue} />
          <Group title="Today" tasks={groups.today} />
          <Group title="Upcoming" tasks={groups.upcoming} />
          <Group title="No due date" tasks={groups.noDate} />
          {groups.completed.length > 0 && (
            <details className="px-3 mt-4">
              <summary className="text-xs font-semibold text-gray-500 cursor-pointer uppercase tracking-wide">
                Completed ({groups.completed.length})
              </summary>
              {groups.completed.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </details>
          )}
          {tasks.length === 0 && <p className="px-3 text-gray-400">No tasks assigned to you yet.</p>}
        </>
      )}
    </div>
  );
}
