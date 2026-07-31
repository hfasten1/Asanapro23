import { useEffect, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDroppable } from "@dnd-kit/core";
import { Project, Task } from "../types";
import { useMoveTask, useCreateTask } from "../api/queries";
import { useTaskPanel } from "../context/TaskPanelContext";
import Avatar from "./Avatar";
import PriorityBadge from "./PriorityBadge";
import DueDateBadge from "./DueDateBadge";

function Card({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const { openTask } = useTaskPanel();
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => openTask(task.id)}
      className="bg-white border rounded-md p-3 mb-2 shadow-sm hover:shadow-md cursor-pointer"
    >
      <p className={`text-sm font-medium mb-2 ${task.completed ? "line-through text-gray-400" : "text-gray-800"}`}>{task.name}</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <PriorityBadge priority={task.priority} />
          <DueDateBadge dueDate={task.dueDate} completed={task.completed} />
        </div>
        <Avatar user={task.assignee} size={22} />
      </div>
      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {task.tags.map((t) => (
            <span key={t.id} style={{ backgroundColor: t.color + "22", color: t.color }} className="text-[10px] px-1.5 py-0.5 rounded">
              {t.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Column({ id, name, tasks, projectId }: { id: string; name: string; tasks: Task[]; projectId: string }) {
  const { setNodeRef } = useDroppable({ id });
  const create = useCreateTask();
  const [adding, setAdding] = useState(false);
  const [taskName, setTaskName] = useState("");

  return (
    <div className="w-72 flex-shrink-0 bg-gray-50 rounded-lg flex flex-col max-h-full">
      <div className="px-3 py-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-700">{name}</span>
        <span className="text-xs text-gray-400">{tasks.length}</span>
      </div>
      <div ref={setNodeRef} className="flex-1 overflow-y-auto scrollbar-thin px-2">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((t) => (
            <Card key={t.id} task={t} />
          ))}
        </SortableContext>
      </div>
      <div className="p-2">
        {adding ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskName.trim()) return;
              create.mutate({ name: taskName, projectId, sectionId: id === "none" ? undefined : id });
              setTaskName("");
              setAdding(false);
            }}
          >
            <input
              autoFocus
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              onBlur={() => setAdding(false)}
              placeholder="Task name"
              className="w-full text-sm border rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-purple/40"
            />
          </form>
        ) : (
          <button onClick={() => setAdding(true)} className="text-xs text-gray-400 hover:text-gray-700 px-1">
            + Add task
          </button>
        )}
      </div>
    </div>
  );
}

export default function BoardView({ project, tasks }: { project: Project; tasks: Task[] }) {
  const sections = project.sections || [];
  const [columns, setColumns] = useState<Record<string, Task[]>>({});
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const move = useMoveTask();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    const topLevel = tasks.filter((t) => !t.parentTaskId && !t.completed);
    const map: Record<string, Task[]> = {};
    for (const s of sections) map[s.id] = [];
    map["none"] = [];
    for (const t of topLevel) {
      const key = t.sectionId && map[t.sectionId] ? t.sectionId : "none";
      map[key].push(t);
    }
    for (const key of Object.keys(map)) map[key].sort((a, b) => a.order - b.order);
    setColumns(map);
  }, [tasks, sections]);

  function findColumnOf(taskId: string) {
    return Object.keys(columns).find((key) => columns[key].some((t) => t.id === taskId));
  }

  function onDragStart(e: DragStartEvent) {
    const id = String(e.active.id);
    for (const key of Object.keys(columns)) {
      const found = columns[key].find((t) => t.id === id);
      if (found) setActiveTask(found);
    }
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = e;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    const sourceCol = findColumnOf(activeId);
    const targetCol = columns[overId] ? overId : findColumnOf(overId);
    if (!sourceCol || !targetCol) return;

    setColumns((prev) => {
      const next = { ...prev };
      const sourceItems = [...next[sourceCol]];
      const idx = sourceItems.findIndex((t) => t.id === activeId);
      const [moved] = sourceItems.splice(idx, 1);
      next[sourceCol] = sourceItems;

      const targetItems = sourceCol === targetCol ? sourceItems : [...next[targetCol]];
      let insertIdx = targetItems.findIndex((t) => t.id === overId);
      if (insertIdx === -1) insertIdx = targetItems.length;
      targetItems.splice(insertIdx, 0, moved);
      next[targetCol] = targetItems;

      move.mutate({ id: activeId, sectionId: targetCol === "none" ? null : targetCol, order: insertIdx });
      return next;
    });
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="flex gap-3 h-full overflow-x-auto px-3 py-3 scrollbar-thin">
        {sections.map((s) => (
          <Column key={s.id} id={s.id} name={s.name} tasks={columns[s.id] || []} projectId={project.id} />
        ))}
        <Column id="none" name="No section" tasks={columns["none"] || []} projectId={project.id} />
      </div>
      <DragOverlay>{activeTask && <Card task={activeTask} />}</DragOverlay>
    </DndContext>
  );
}
