import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTeams } from "../api/queries";
import { api } from "../api/client";
import { useQueryClient } from "@tanstack/react-query";
import Avatar from "../components/Avatar";

export default function TeamsPage() {
  const { activeWorkspaceId } = useAuth();
  const { data: teams } = useTeams(activeWorkspaceId || undefined);
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function createTeam(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post("/teams", { name, workspaceId: activeWorkspaceId });
    qc.invalidateQueries({ queryKey: ["teams", activeWorkspaceId] });
    setName("");
    setCreating(false);
  }

  return (
    <div className="max-w-4xl mx-auto py-6 px-3">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold">Teams</h1>
        <button onClick={() => setCreating((v) => !v)} className="text-sm text-brand-purple font-medium">
          + New team
        </button>
      </div>
      {creating && (
        <form onSubmit={createTeam} className="flex gap-2 mb-4">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Team name"
            className="flex-1 border rounded-md px-3 py-2 text-sm"
          />
          <button type="submit" className="px-4 py-2 text-sm rounded-md bg-brand-purple text-white font-medium">
            Create
          </button>
        </form>
      )}
      <div className="grid grid-cols-2 gap-4">
        {teams?.map((t) => (
          <div key={t.id} className="border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.color }} />
              <h3 className="font-semibold">{t.name}</h3>
            </div>
            {t.description && <p className="text-sm text-gray-500 mb-3">{t.description}</p>}
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">{t._count?.projects ?? 0} projects</span>
              <div className="flex -space-x-1.5">
                {t.members.slice(0, 5).map((m) => (
                  <Avatar key={m.user.id} user={m.user} size={22} />
                ))}
              </div>
            </div>
          </div>
        ))}
        {teams?.length === 0 && <p className="text-gray-400 text-sm">No teams yet.</p>}
      </div>
    </div>
  );
}
