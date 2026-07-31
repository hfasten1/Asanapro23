import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCreateProject, useTeams } from "../api/queries";
import { Project, ViewType } from "../types";
import Modal from "./Modal";

const COLORS = ["#4573D2", "#7B68EE", "#E8384F", "#F0B400", "#14A454", "#8E44AD", "#FF7A59", "#04AA6D"];

export default function CreateProjectModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (project: Project) => void;
}) {
  const { activeWorkspaceId } = useAuth();
  const { data: teams } = useTeams(activeWorkspaceId || undefined);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [teamId, setTeamId] = useState("");
  const [defaultView, setDefaultView] = useState<ViewType>("list");
  const create = useCreateProject(activeWorkspaceId || undefined);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const project = await create.mutateAsync({ name, description, color, teamId: teamId || undefined, defaultView });
    onCreated(project);
  }

  return (
    <Modal onClose={onClose} title="New project">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Project name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Marketing Campaign"
            className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple"
          />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Team</label>
            <select value={teamId} onChange={(e) => setTeamId(e.target.value)} className="w-full border rounded-md px-3 py-2 text-sm">
              <option value="">No team</option>
              {teams?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Default view</label>
            <select value={defaultView} onChange={(e) => setDefaultView(e.target.value as ViewType)} className="w-full border rounded-md px-3 py-2 text-sm">
              <option value="list">List</option>
              <option value="board">Board</option>
              <option value="calendar">Calendar</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Color</label>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-full ${color === c ? "ring-2 ring-offset-2 ring-gray-400" : ""}`}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm rounded-md text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button
            type="submit"
            disabled={create.isPending}
            className="px-4 py-2 text-sm rounded-md bg-brand-purple text-white font-medium hover:opacity-90 disabled:opacity-50"
          >
            {create.isPending ? "Creating…" : "Create project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
