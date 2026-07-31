import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSearch } from "../api/queries";
import { useTaskPanel } from "../context/TaskPanelContext";
import Modal from "./Modal";

export default function SearchModal({ onClose }: { onClose: () => void }) {
  const { activeWorkspaceId } = useAuth();
  const [query, setQuery] = useState("");
  const { data } = useSearch(query, activeWorkspaceId || undefined);
  const navigate = useNavigate();
  const { openTask } = useTaskPanel();

  return (
    <Modal onClose={onClose} title="Search">
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search tasks and projects…"
        className="w-full border rounded-md px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-brand-purple"
      />
      {query.length > 1 && (
        <div className="space-y-4 max-h-80 overflow-y-auto">
          {data?.projects?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Projects</p>
              {data.projects.map((p: any) => (
                <button
                  key={p.id}
                  onClick={() => {
                    navigate(`/projects/${p.id}`);
                    onClose();
                  }}
                  className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 text-sm"
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name}
                </button>
              ))}
            </div>
          )}
          {data?.tasks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Tasks</p>
              {data.tasks.map((t: any) => (
                <button
                  key={t.id}
                  onClick={() => {
                    openTask(t.id);
                    onClose();
                  }}
                  className="w-full text-left px-2 py-1.5 rounded hover:bg-gray-50 text-sm flex items-center justify-between"
                >
                  <span className={t.completed ? "line-through text-gray-400" : ""}>{t.name}</span>
                  {t.project && <span className="text-xs text-gray-400">{t.project.name}</span>}
                </button>
              ))}
            </div>
          )}
          {data && data.projects?.length === 0 && data.tasks?.length === 0 && (
            <p className="text-sm text-gray-400">No results found.</p>
          )}
        </div>
      )}
    </Modal>
  );
}
