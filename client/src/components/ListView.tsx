import { FormEvent, useState } from "react";
import { Project, Task } from "../types";
import { useCreateTask } from "../api/queries";
import TaskRow from "./TaskRow";

function SectionBlock({ sectionId, sectionName, projectId, tasks }: { sectionId: string | null; sectionName: string; projectId: string; tasks: Task[] }) {
  const [collapsed, setCollapsed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const create = useCreateTask();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    create.mutate({ name, projectId, sectionId: sectionId || undefined });
    setName("");
  }

  const activeTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);

  return (
    <div className="mb-2">
      <button onClick={() => setCollapsed((v) => !v)} className="flex items-center gap-2 px-3 py-2 w-full text-left">
        <span className={`text-gray-400 text-xs transition-transform ${collapsed ? "-rotate-90" : ""}`}>▾</span>
        <span className="text-sm font-semibold text-gray-700">{sectionName}</span>
        <span className="text-xs text-gray-400">{tasks.length}</span>
      </button>
      {!collapsed && (
        <div>
          {activeTasks.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
          {completedTasks.length > 0 && (
            <details className="px-3">
              <summary className="text-xs text-gray-400 cursor-pointer py-1">{completedTasks.length} completed</summary>
              {completedTasks.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </details>
          )}
          {adding ? (
            <form onSubmit={submit} className="flex items-center gap-2 px-3 py-2">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => !name && setAdding(false)}
                placeholder="Task name"
                className="flex-1 text-sm border-b border-gray-300 focus:outline-none focus:border-brand-purple py-1"
              />
              <button type="submit" className="text-xs text-brand-purple font-medium">
                Add
              </button>
            </form>
          ) : (
            <button onClick={() => setAdding(true)} className="text-sm text-gray-400 hover:text-gray-700 px-3 py-2">
              + Add task
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ListView({ project, tasks }: { project: Project; tasks: Task[] }) {
  const topLevel = tasks.filter((t) => !t.parentTaskId);
  const sections = project.sections || [];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 px-3 py-2 text-xs font-semibold text-gray-400 border-b sticky top-0 bg-white">
        <span className="w-4" />
        <span className="flex-1">Task name</span>
        <span className="w-32 text-right">Priority / Due</span>
        <span className="w-6" />
      </div>
      {sections.map((s) => (
        <SectionBlock key={s.id} sectionId={s.id} sectionName={s.name} projectId={project.id} tasks={topLevel.filter((t) => t.sectionId === s.id)} />
      ))}
      <SectionBlock sectionId={null} sectionName="No section" projectId={project.id} tasks={topLevel.filter((t) => !t.sectionId)} />
    </div>
  );
}
