import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useProject, useTasks, useUpdateProject, useWorkspaceUsers, useAddProjectMember, useCreateSection } from "../api/queries";
import { ViewType } from "../types";
import Avatar from "../components/Avatar";
import ListView from "../components/ListView";
import BoardView from "../components/BoardView";
import CalendarView from "../components/CalendarView";

const TABS: { id: ViewType; label: string }[] = [
  { id: "list", label: "List" },
  { id: "board", label: "Board" },
  { id: "calendar", label: "Calendar" },
];

export default function ProjectView() {
  const { projectId } = useParams();
  const { data: project } = useProject(projectId);
  const { data: tasks } = useTasks({ projectId });
  const updateProject = useUpdateProject(projectId || "");
  const { activeWorkspaceId } = useAuth();
  const { data: users } = useWorkspaceUsers(activeWorkspaceId || undefined);
  const addMember = useAddProjectMember(projectId || "");
  const createSection = useCreateSection(projectId || "");
  const [view, setView] = useState<ViewType | null>(null);
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [showAddSection, setShowAddSection] = useState(false);
  const [sectionName, setSectionName] = useState("");

  if (!project || !tasks) return <div className="p-6 text-gray-400">Loading…</div>;

  const activeView = view || project.defaultView;
  const memberIds = new Set(project.members.map((m) => m.user.id));

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 pt-5 pb-2 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
            <h1 className="text-xl font-semibold">{project.name}</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {project.members.slice(0, 5).map((m) => (
                <div key={m.user.id} className="ring-2 ring-white rounded-full">
                  <Avatar user={m.user} size={26} />
                </div>
              ))}
            </div>
            <div className="relative">
              <button
                onClick={() => setShowMemberPicker((v) => !v)}
                className="text-sm border rounded-md px-2 py-1 text-gray-500 hover:bg-gray-50"
              >
                + Invite
              </button>
              {showMemberPicker && (
                <div className="absolute right-0 mt-1 w-56 bg-white border rounded-md shadow-lg z-10 py-1 max-h-64 overflow-y-auto">
                  {users
                    ?.filter((u) => !memberIds.has(u.id))
                    .map((u) => (
                      <button
                        key={u.id}
                        onClick={() => {
                          addMember.mutate(u.id);
                          setShowMemberPicker(false);
                        }}
                        className="w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Avatar user={u} size={20} />
                        {u.name}
                      </button>
                    ))}
                  {users?.filter((u) => !memberIds.has(u.id)).length === 0 && (
                    <p className="px-3 py-1.5 text-xs text-gray-400">Everyone is already a member</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        {project.description && <p className="text-sm text-gray-500 mt-1 mb-2">{project.description}</p>}

        <div className="flex items-center gap-1 mt-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px ${
                activeView === t.id ? "border-brand-purple text-brand-purple" : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            onClick={() => updateProject.mutate({ defaultView: activeView })}
            className="ml-auto text-xs text-gray-400 hover:text-gray-700"
            title="Save current view as default"
          >
            Set as default
          </button>
          {activeView === "list" && (
            <div className="relative">
              {showAddSection ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (sectionName.trim()) createSection.mutate(sectionName);
                    setSectionName("");
                    setShowAddSection(false);
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    autoFocus
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    onBlur={() => setShowAddSection(false)}
                    placeholder="Section name"
                    className="text-xs border rounded px-2 py-1"
                  />
                </form>
              ) : (
                <button onClick={() => setShowAddSection(true)} className="text-xs text-gray-400 hover:text-gray-700">
                  + Section
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {activeView === "list" && <ListView project={project} tasks={tasks} />}
        {activeView === "board" && <BoardView project={project} tasks={tasks} />}
        {activeView === "calendar" && <CalendarView tasks={tasks} />}
      </div>
    </div>
  );
}
