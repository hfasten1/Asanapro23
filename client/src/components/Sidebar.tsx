import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useProjects, useTeams } from "../api/queries";
import CreateProjectModal from "./CreateProjectModal";

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium ${
    isActive ? "bg-brand-purple/10 text-brand-purple" : "text-gray-700 hover:bg-gray-100"
  }`;

export default function Sidebar() {
  const { activeWorkspaceId, workspaces, setActiveWorkspaceId } = useAuth();
  const { data: projects } = useProjects(activeWorkspaceId || undefined);
  const { data: teams } = useTeams(activeWorkspaceId || undefined);
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  return (
    <aside className="w-64 flex-shrink-0 bg-[#fbf8f4] border-r border-gray-200 h-full flex flex-col">
      <div className="p-3 border-b border-gray-200">
        <select
          value={activeWorkspaceId || ""}
          onChange={(e) => setActiveWorkspaceId(e.target.value)}
          className="w-full text-sm font-semibold bg-transparent focus:outline-none cursor-pointer"
        >
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      <nav className="p-2 space-y-0.5">
        <NavLink to="/" end className={navItemClass}>
          🏠 Home
        </NavLink>
        <NavLink to="/my-tasks" className={navItemClass}>
          ✅ My tasks
        </NavLink>
        <NavLink to="/inbox" className={navItemClass}>
          🔔 Inbox
        </NavLink>
        <NavLink to="/teams" className={navItemClass}>
          👥 Teams
        </NavLink>
      </nav>

      <div className="px-4 pt-4 pb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Projects</span>
        <button
          onClick={() => setShowCreate(true)}
          className="text-gray-500 hover:text-brand-purple text-lg leading-none"
          title="Create project"
        >
          +
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5 scrollbar-thin">
        {projects?.map((p) => (
          <NavLink key={p.id} to={`/projects/${p.id}`} className={navItemClass}>
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
            <span className="truncate">{p.name}</span>
          </NavLink>
        ))}
        {projects?.length === 0 && <p className="text-xs text-gray-400 px-3">No projects yet</p>}
      </div>

      {teams && teams.length > 0 && (
        <div className="px-4 pt-2 pb-2 border-t border-gray-200">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Teams</span>
          <div className="mt-1 space-y-0.5">
            {teams.map((t) => (
              <div key={t.id} className="flex items-center gap-2 px-1 py-1 text-sm text-gray-700">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                {t.name}
              </div>
            ))}
          </div>
        </div>
      )}

      {showCreate && (
        <CreateProjectModal
          onClose={() => setShowCreate(false)}
          onCreated={(project) => {
            setShowCreate(false);
            navigate(`/projects/${project.id}`);
          }}
        />
      )}
    </aside>
  );
}
