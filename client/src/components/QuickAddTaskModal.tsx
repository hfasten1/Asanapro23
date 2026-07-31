import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCreateTask, useProject, useProjects, useWorkspaceUsers } from "../api/queries";
import Modal from "./Modal";

export default function QuickAddTaskModal({ onClose, defaultProjectId }: { onClose: () => void; defaultProjectId?: string }) {
  const { activeWorkspaceId, user } = useAuth();
  const { data: projects } = useProjects(activeWorkspaceId || undefined);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const { data: project } = useProject(projectId || undefined);
  const { data: users } = useWorkspaceUsers(activeWorkspaceId || undefined);
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [sectionId, setSectionId] = useState("");
  const create = useCreateTask();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await create.mutateAsync({
      name,
      projectId: projectId || undefined,
      sectionId: sectionId || undefined,
      assigneeId: assigneeId || undefined,
      dueDate: dueDate || undefined,
    });
    onClose();
  }

  return (
    <Modal onClose={onClose} title="Create task">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Task name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="What needs to be done?"
            className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple"
          />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Project</label>
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setSectionId("");
              }}
              className="w-full border rounded-md px-3 py-2 text-sm"
            >
              <option value="">My Tasks (no project)</option>
              {projects?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          {project && (
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Section</label>
              <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-full border rounded-md px-3 py-2 text-sm">
                <option value="">None</option>
                {project.sections?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Assignee</label>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="w-full border rounded-md px-3 py-2 text-sm">
              <option value="">Unassigned</option>
              <option value={user?.id}>Me</option>
              {users?.filter((u) => u.id !== user?.id).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full border rounded-md px-3 py-2 text-sm" />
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
            {create.isPending ? "Creating…" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
