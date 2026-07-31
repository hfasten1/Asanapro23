import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../api/queries";
import Avatar from "./Avatar";
import SearchModal from "./SearchModal";
import QuickAddTaskModal from "./QuickAddTaskModal";

export default function TopBar() {
  const { user, logout } = useAuth();
  const { data: notifications } = useNotifications();
  const unread = notifications?.filter((n) => !n.read).length || 0;
  const [showSearch, setShowSearch] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="h-14 flex-shrink-0 border-b border-gray-200 flex items-center justify-between px-4 bg-white">
      <button
        onClick={() => setShowSearch(true)}
        className="flex items-center gap-2 text-sm text-gray-400 border rounded-md px-3 py-1.5 w-72 hover:border-gray-300"
      >
        🔍 <span>Search tasks, projects…</span>
      </button>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setShowQuickAdd(true)}
          className="bg-brand-purple text-white text-sm font-medium rounded-md px-3 py-1.5 hover:opacity-90"
        >
          + Create
        </button>
        <button
          onClick={() => navigate("/inbox")}
          className="relative text-gray-500 hover:text-gray-800 text-lg"
          title="Inbox"
        >
          🔔
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
              {unread}
            </span>
          )}
        </button>
        <div className="relative">
          <button onClick={() => setShowMenu((v) => !v)}>
            <Avatar user={user} size={30} />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white border rounded-md shadow-lg py-1 z-50">
              <div className="px-3 py-2 text-sm border-b">
                <p className="font-medium truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-red-600"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </div>

      {showSearch && <SearchModal onClose={() => setShowSearch(false)} />}
      {showQuickAdd && <QuickAddTaskModal onClose={() => setShowQuickAdd(false)} />}
    </header>
  );
}
