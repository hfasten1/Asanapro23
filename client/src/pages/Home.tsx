import { Link } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "../context/AuthContext";
import { useProjects, useTasks } from "../api/queries";
import Avatar from "../components/Avatar";
import DueDateBadge from "../components/DueDateBadge";
import { useTaskPanel } from "../context/TaskPanelContext";

export default function Home() {
  const { user, activeWorkspaceId } = useAuth();
  const { data: projects } = useProjects(activeWorkspaceId || undefined);
  const { data: myTasks } = useTasks({ assigneeId: "me", completed: false, workspaceId: activeWorkspaceId || undefined });
  const { openTask } = useTaskPanel();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="max-w-5xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-1">
        {greeting}, {user?.name?.split(" ")[0]}
      </h1>
      <p className="text-gray-500 mb-8">{format(new Date(), "EEEE, MMMM d")}</p>

      <div className="grid grid-cols-2 gap-8">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700">My tasks</h2>
            <Link to="/my-tasks" className="text-xs text-brand-purple font-medium">
              View all
            </Link>
          </div>
          <div className="border rounded-lg divide-y">
            {myTasks?.slice(0, 6).map((t) => (
              <button key={t.id} onClick={() => openTask(t.id)} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 text-left">
                <span className="flex-1 text-sm truncate">{t.name}</span>
                <DueDateBadge dueDate={t.dueDate} />
              </button>
            ))}
            {myTasks?.length === 0 && <p className="text-sm text-gray-400 px-3 py-4">You're all caught up 🎉</p>}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Projects</h2>
          <div className="grid grid-cols-2 gap-3">
            {projects?.map((p) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="border rounded-lg p-3 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-sm font-medium truncate">{p.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">{p._count?.tasks ?? 0} tasks</span>
                  <div className="flex -space-x-1.5">
                    {p.members.slice(0, 3).map((m) => (
                      <Avatar key={m.user.id} user={m.user} size={20} />
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
