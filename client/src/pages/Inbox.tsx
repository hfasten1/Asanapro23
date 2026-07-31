import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useMarkAllRead, useMarkNotificationRead, useNotifications } from "../api/queries";
import Avatar from "../components/Avatar";
import { useTaskPanel } from "../context/TaskPanelContext";

const ICONS: Record<string, string> = {
  ASSIGNED: "📌",
  MENTIONED: "💬",
  COMMENTED: "💬",
  COMPLETED: "✅",
  DUE_SOON: "⏰",
  ADDED_TO_PROJECT: "📁",
};

export default function Inbox() {
  const { data: notifications } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllRead();
  const { openTask } = useTaskPanel();
  const navigate = useNavigate();

  function handleClick(n: any) {
    markRead.mutate(n.id);
    if (n.link?.startsWith("/tasks/")) {
      openTask(n.link.replace("/tasks/", ""));
    } else if (n.link) {
      navigate(n.link);
    }
  }

  return (
    <div className="max-w-2xl mx-auto py-6">
      <div className="flex items-center justify-between px-3 mb-4">
        <h1 className="text-xl font-semibold">Inbox</h1>
        <button onClick={() => markAll.mutate()} className="text-xs text-brand-purple font-medium">
          Mark all as read
        </button>
      </div>
      <div className="border rounded-lg divide-y">
        {notifications?.map((n) => (
          <button
            key={n.id}
            onClick={() => handleClick(n)}
            className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 ${!n.read ? "bg-brand-purple/5" : ""}`}
          >
            <Avatar user={n.actor} size={30} />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-800">
                {ICONS[n.type] || "🔔"} {n.message}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{format(new Date(n.createdAt), "MMM d, h:mm a")}</p>
            </div>
            {!n.read && <span className="w-2 h-2 rounded-full bg-brand-purple mt-1.5 flex-shrink-0" />}
          </button>
        ))}
        {notifications?.length === 0 && <p className="text-sm text-gray-400 px-4 py-8 text-center">No notifications yet.</p>}
      </div>
    </div>
  );
}
