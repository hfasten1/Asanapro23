import { Fragment, FormEvent, useEffect, useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import {
  useAddAttachment,
  useAddComment,
  useDeleteTask,
  useProject,
  useSetCustomFieldValue,
  useTags,
  useTask,
  useTaskDependencies,
  useTasks,
  useTaskTags,
  useToggleFollow,
  useToggleLike,
  useUpdateTask,
  useWorkspaceUsers,
  useCreateTask,
} from "../api/queries";
import { Priority } from "../types";
import Avatar from "./Avatar";
import PriorityBadge from "./PriorityBadge";
import { useTaskPanel } from "../context/TaskPanelContext";

const PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

function ActivityLine({ type, actor, meta, createdAt }: any) {
  const verb: Record<string, string> = {
    TASK_CREATED: "created this task",
    TASK_COMPLETED: "marked this task complete",
    TASK_REOPENED: "marked this task incomplete",
    TASK_ASSIGNED: "changed the assignee",
    TASK_UNASSIGNED: "removed the assignee",
    TASK_DUE_DATE_CHANGED: "changed the due date",
    TASK_PRIORITY_CHANGED: `set priority to ${meta?.priority || ""}`,
    TASK_MOVED_SECTION: "moved this task",
    COMMENT_ADDED: "commented",
    TAG_ADDED: "added a tag",
    TAG_REMOVED: "removed a tag",
    SUBTASK_ADDED: "added a subtask",
    DEPENDENCY_ADDED: "added a dependency",
    ATTACHMENT_ADDED: `attached ${meta?.fileName || "a file"}`,
    PROJECT_CREATED: "created this project",
    MEMBER_ADDED: "added a member",
  };
  return (
    <div className="flex items-start gap-2 text-xs text-gray-500 py-1">
      <Avatar user={actor} size={18} />
      <span>
        <span className="font-medium text-gray-700">{actor?.name}</span> {verb[type] || type.toLowerCase()} ·{" "}
        {format(new Date(createdAt), "MMM d, h:mm a")}
      </span>
    </div>
  );
}

export default function TaskDetailPanel({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const { user, activeWorkspaceId } = useAuth();
  const { data: task } = useTask(taskId);
  const update = useUpdateTask(taskId);
  const del = useDeleteTask();
  const { data: project } = useProject(task?.projectId || undefined);
  const { data: users } = useWorkspaceUsers(activeWorkspaceId || undefined);
  const { data: tags } = useTags(activeWorkspaceId || undefined);
  const taskTags = useTaskTags(taskId);
  const deps = useTaskDependencies(taskId);
  const follow = useToggleFollow(taskId);
  const like = useToggleLike(taskId);
  const addComment = useAddComment(taskId);
  const addAttachment = useAddAttachment(taskId);
  const setCustomField = useSetCustomFieldValue(taskId);
  const createTask = useCreateTask();
  const { openTask } = useTaskPanel();
  const { data: subtasks } = useTasks({ parentTaskId: taskId });
  const { data: allProjectTasks } = useTasks({ projectId: task?.projectId || undefined });
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [comment, setComment] = useState("");
  const [subtaskName, setSubtaskName] = useState("");
  const [showAddTag, setShowAddTag] = useState(false);
  const [showAddDep, setShowAddDep] = useState(false);
  const [attachUrl, setAttachUrl] = useState("");
  const [attachName, setAttachName] = useState("");

  useEffect(() => {
    setName(task?.name || "");
    setNotes(task?.notes || "");
  }, [task?.id]);

  if (!task) {
    return (
      <div className="fixed inset-y-0 right-0 w-[560px] bg-white border-l shadow-2xl z-40 flex items-center justify-center text-gray-400">
        Loading…
      </div>
    );
  }

  const isFollowing = task.followers.some((f) => f.userId === user?.id);
  const isLiked = task.likes.some((l) => l.userId === user?.id);

  async function toggleSubtask(subtaskId: string, completed: boolean) {
    await api.patch(`/tasks/${subtaskId}`, { completed });
    qc.invalidateQueries({ queryKey: ["tasks"] });
  }

  function submitComment(e: FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    addComment.mutate(comment);
    setComment("");
  }

  function submitSubtask(e: FormEvent) {
    e.preventDefault();
    if (!subtaskName.trim()) return;
    createTask.mutate({ name: subtaskName, parentTaskId: taskId, projectId: task?.projectId || undefined });
    setSubtaskName("");
  }

  function submitAttachment(e: FormEvent) {
    e.preventDefault();
    if (!attachUrl.trim()) return;
    addAttachment.mutate({ fileName: attachName || attachUrl, url: attachUrl });
    setAttachUrl("");
    setAttachName("");
  }

  return (
    <div className="fixed inset-y-0 right-0 w-[560px] bg-white border-l shadow-2xl z-40 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          {task.project && (
            <>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: task.project.color }} />
              {task.project.name}
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => follow.mutate(!isFollowing)}
            className={`text-xs px-2 py-1 rounded border ${isFollowing ? "bg-brand-purple/10 text-brand-purple border-brand-purple/30" : "text-gray-500"}`}
          >
            {isFollowing ? "Following" : "Follow"}
          </button>
          <button
            onClick={() => {
              if (confirm("Delete this task?")) {
                del.mutate(taskId);
                onClose();
              }
            }}
            className="text-gray-400 hover:text-red-500 text-sm"
            title="Delete task"
          >
            🗑
          </button>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">
            &times;
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4 space-y-5">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={task.completed}
            onChange={(e) => update.mutate({ completed: e.target.checked })}
            className="mt-2 w-5 h-5 accent-green-600 flex-shrink-0"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name !== task.name && update.mutate({ name })}
            className={`flex-1 text-xl font-semibold focus:outline-none border-b border-transparent focus:border-gray-300 py-1 ${
              task.completed ? "line-through text-gray-400" : ""
            }`}
          />
          <button
            onClick={() => like.mutate(!isLiked)}
            className={`text-lg mt-1 ${isLiked ? "text-red-500" : "text-gray-300 hover:text-red-400"}`}
            title="Like"
          >
            ♥
          </button>
        </div>

        <div className="grid grid-cols-[110px_1fr] gap-y-3 text-sm items-center">
          <span className="text-gray-500">Assignee</span>
          <select
            value={task.assigneeId || ""}
            onChange={(e) => update.mutate({ assigneeId: e.target.value || null })}
            className="border rounded-md px-2 py-1 text-sm w-fit"
          >
            <option value="">Unassigned</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <span className="text-gray-500">Due date</span>
          <input
            type="date"
            value={task.dueDate ? task.dueDate.slice(0, 10) : ""}
            onChange={(e) => update.mutate({ dueDate: e.target.value || null })}
            className="border rounded-md px-2 py-1 text-sm w-fit"
          />

          <span className="text-gray-500">Priority</span>
          <div className="flex items-center gap-2">
            <select
              value={task.priority || ""}
              onChange={(e) => update.mutate({ priority: e.target.value || null })}
              className="border rounded-md px-2 py-1 text-sm w-fit"
            >
              <option value="">None</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <PriorityBadge priority={task.priority} />
          </div>

          {project?.sections && (
            <>
              <span className="text-gray-500">Section</span>
              <select
                value={task.sectionId || ""}
                onChange={(e) => update.mutate({ sectionId: e.target.value || null })}
                className="border rounded-md px-2 py-1 text-sm w-fit"
              >
                <option value="">None</option>
                {project.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </>
          )}

          <span className="text-gray-500">Tags</span>
          <div className="flex flex-wrap items-center gap-1">
            {task.tags.map((t) => (
              <span
                key={t.id}
                onClick={() => taskTags.remove.mutate(t.id)}
                style={{ backgroundColor: t.color + "22", color: t.color }}
                className="text-xs px-1.5 py-0.5 rounded cursor-pointer"
                title="Click to remove"
              >
                {t.name} ×
              </span>
            ))}
            <div className="relative">
              <button onClick={() => setShowAddTag((v) => !v)} className="text-xs text-gray-400 hover:text-gray-700 px-1">
                + Add
              </button>
              {showAddTag && (
                <div className="absolute z-10 top-6 left-0 bg-white border rounded shadow-md w-40 py-1">
                  {tags
                    ?.filter((t) => !task.tags.some((tt) => tt.id === t.id))
                    .map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          taskTags.add.mutate(t.id);
                          setShowAddTag(false);
                        }}
                        className="w-full text-left px-2 py-1 text-xs hover:bg-gray-50"
                      >
                        <span style={{ color: t.color }}>● </span>
                        {t.name}
                      </button>
                    ))}
                  {tags?.length === 0 && <p className="px-2 text-xs text-gray-400">No tags yet</p>}
                </div>
              )}
            </div>
          </div>

          {project?.customFields?.map((pf) => {
            const existing = task.customFieldValues.find((v) => v.customField.id === pf.customField.id);
            return (
              <Fragment key={pf.id}>
                <span className="text-gray-500">
                  {pf.customField.name}
                </span>
                <div>
                  {pf.customField.type === "SINGLE_SELECT" ? (
                    <select
                      value={existing?.value || ""}
                      onChange={(e) => setCustomField.mutate({ fieldId: pf.customField.id, value: e.target.value })}
                      className="border rounded-md px-2 py-1 text-sm w-fit"
                    >
                      <option value="">None</option>
                      {pf.customField.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      defaultValue={existing?.value || ""}
                      onBlur={(e) => setCustomField.mutate({ fieldId: pf.customField.id, value: e.target.value })}
                      type={pf.customField.type === "NUMBER" ? "number" : pf.customField.type === "DATE" ? "date" : "text"}
                      className="border rounded-md px-2 py-1 text-sm w-fit"
                    />
                  )}
                </div>
              </Fragment>
            );
          })}
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1">Description</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== task.notes && update.mutate({ notes })}
            placeholder="Add a description…"
            rows={3}
            className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/40"
          />
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1">
            Subtasks {subtasks && subtasks.length > 0 ? `(${subtasks.filter((s) => s.completed).length}/${subtasks.length})` : ""}
          </p>
          <div className="space-y-1">
            {subtasks?.map((st) => (
              <div key={st.id} className="flex items-center gap-2 text-sm py-1 border-b border-gray-50">
                <input
                  type="checkbox"
                  checked={st.completed}
                  onChange={(e) => toggleSubtask(st.id, e.target.checked)}
                  className="accent-green-600"
                />
                <button
                  onClick={() => openTask(st.id)}
                  className={`flex-1 text-left hover:underline ${st.completed ? "line-through text-gray-400" : ""}`}
                >
                  {st.name}
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={submitSubtask} className="flex items-center gap-2 mt-2">
            <input
              value={subtaskName}
              onChange={(e) => setSubtaskName(e.target.value)}
              placeholder="Add subtask…"
              className="flex-1 border rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/40"
            />
            <button type="submit" className="text-sm text-brand-purple font-medium">
              Add
            </button>
          </form>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1">Dependencies (blocked by)</p>
          <div className="space-y-1">
            {task.dependsOn.map((d) => (
              <div key={d.id} className="flex items-center justify-between text-sm py-1">
                <button onClick={() => openTask(d.id)} className={`hover:underline ${d.completed ? "line-through text-gray-400" : ""}`}>
                  {d.name}
                </button>
                <button onClick={() => deps.remove.mutate(d.id)} className="text-gray-300 hover:text-red-500 text-xs">
                  remove
                </button>
              </div>
            ))}
          </div>
          <div className="relative">
            <button onClick={() => setShowAddDep((v) => !v)} className="text-xs text-gray-400 hover:text-gray-700">
              + Add dependency
            </button>
            {showAddDep && (
              <div className="absolute z-10 top-6 left-0 bg-white border rounded shadow-md w-64 py-1 max-h-52 overflow-y-auto">
                {allProjectTasks
                  ?.filter((t) => t.id !== taskId && !task.dependsOn.some((d) => d.id === t.id))
                  .map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        deps.add.mutate(t.id);
                        setShowAddDep(false);
                      }}
                      className="w-full text-left px-2 py-1 text-xs hover:bg-gray-50"
                    >
                      {t.name}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1">Attachments</p>
          <div className="space-y-1">
            {task.attachments?.map((a) => (
              <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="block text-sm text-brand-blue hover:underline truncate">
                📎 {a.fileName}
              </a>
            ))}
          </div>
          <form onSubmit={submitAttachment} className="flex items-center gap-2 mt-2">
            <input
              value={attachName}
              onChange={(e) => setAttachName(e.target.value)}
              placeholder="File name"
              className="w-28 border rounded-md px-2 py-1.5 text-sm"
            />
            <input
              value={attachUrl}
              onChange={(e) => setAttachUrl(e.target.value)}
              placeholder="https://…"
              className="flex-1 border rounded-md px-2 py-1.5 text-sm"
            />
            <button type="submit" className="text-sm text-brand-purple font-medium">
              Add
            </button>
          </form>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-2">Activity</p>
          <div className="space-y-2">
            {task.activities?.map((a) => (
              <ActivityLine key={a.id} {...a} />
            ))}
            {task.comments?.map((c) => (
              <div key={c.id} className="flex items-start gap-2 py-2 border-t border-gray-50">
                <Avatar user={c.author} size={26} />
                <div className="flex-1">
                  <p className="text-sm">
                    <span className="font-medium">{c.author.name}</span>{" "}
                    <span className="text-xs text-gray-400">{format(new Date(c.createdAt), "MMM d, h:mm a")}</span>
                  </p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{c.body}</p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={submitComment} className="flex items-start gap-2 mt-3">
            <Avatar user={user} size={26} />
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a comment…"
              rows={2}
              className="flex-1 border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/40"
            />
            <button type="submit" className="text-sm text-brand-purple font-medium mt-1">
              Post
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
