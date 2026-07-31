import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { logActivity, notify } from "../utils/activity";

const router = Router();
router.use(requireAuth);

const taskInclude = {
  assignee: { select: { id: true, name: true, avatarColor: true, email: true } },
  creator: { select: { id: true, name: true, avatarColor: true } },
  tags: { include: { tag: true } },
  subtasks: { select: { id: true, name: true, completed: true } },
  _count: { select: { subtasks: true, comments: true, attachments: true } },
  customFieldValues: { include: { customField: true } },
  dependsOn: { include: { dependsOnTask: { select: { id: true, name: true, completed: true } } } },
  followers: { select: { userId: true } },
  likes: { select: { userId: true } },
  project: { select: { id: true, name: true, color: true } },
  section: { select: { id: true, name: true } },
} as const;

function serializeTask(t: any) {
  return {
    ...t,
    tags: t.tags?.map((tt: any) => tt.tag) ?? [],
    customFieldValues: t.customFieldValues?.map((v: any) => ({ ...v, customField: { ...v.customField, options: JSON.parse(v.customField.options) } })) ?? [],
    dependsOn: t.dependsOn?.map((d: any) => d.dependsOnTask) ?? [],
  };
}

// List tasks with filters: projectId, assigneeId(me), completed, sectionId
router.get("/", async (req: AuthedRequest, res) => {
  const { projectId, assigneeId, completed, parentTaskId, workspaceId } = req.query;
  const where: any = {};
  if (projectId) where.projectId = String(projectId);
  if (assigneeId) where.assigneeId = assigneeId === "me" ? req.userId : String(assigneeId);
  if (completed !== undefined) where.completed = completed === "true";
  if (parentTaskId !== undefined) where.parentTaskId = parentTaskId === "null" ? null : String(parentTaskId);
  if (workspaceId) where.project = { workspaceId: String(workspaceId) };

  const tasks = await prisma.task.findMany({
    where,
    include: taskInclude,
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  res.json(tasks.map(serializeTask));
});

router.get("/:id", async (req, res) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id },
    include: {
      ...taskInclude,
      comments: { include: { author: { select: { id: true, name: true, avatarColor: true } } }, orderBy: { createdAt: "asc" } },
      attachments: true,
    },
  });
  if (!task) return res.status(404).json({ error: "Not found" });

  const activities = await prisma.activity.findMany({
    where: { taskId: req.params.id },
    include: { actor: { select: { id: true, name: true, avatarColor: true } } },
    orderBy: { createdAt: "asc" },
  });

  res.json({ ...serializeTask(task), activities: activities.map((a) => ({ ...a, meta: JSON.parse(a.meta) })) });
});

const createSchema = z.object({
  name: z.string().min(1),
  notes: z.string().optional(),
  projectId: z.string().optional(),
  sectionId: z.string().optional(),
  parentTaskId: z.string().optional(),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
  startDate: z.string().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;

  let order = 0;
  if (d.sectionId) {
    const max = await prisma.task.aggregate({ where: { sectionId: d.sectionId }, _max: { order: true } });
    order = (max._max.order ?? -1) + 1;
  }

  const task = await prisma.task.create({
    data: {
      name: d.name,
      notes: d.notes || "",
      projectId: d.projectId,
      sectionId: d.sectionId,
      parentTaskId: d.parentTaskId,
      assigneeId: d.assigneeId,
      dueDate: d.dueDate ? new Date(d.dueDate) : undefined,
      startDate: d.startDate ? new Date(d.startDate) : undefined,
      priority: d.priority,
      creatorId: req.userId!,
      order,
      followers: { create: { userId: req.userId! } },
    },
    include: taskInclude,
  });

  await logActivity({ type: d.parentTaskId ? "SUBTASK_ADDED" : "TASK_CREATED", actorId: req.userId!, taskId: d.parentTaskId || task.id, projectId: d.projectId, meta: { name: d.name } });

  if (d.assigneeId && d.assigneeId !== req.userId) {
    await notify({ recipientId: d.assigneeId, actorId: req.userId, type: "ASSIGNED", message: `assigned you a task: ${d.name}`, link: `/tasks/${task.id}` });
  }

  res.json(serializeTask(task));
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  notes: z.string().optional(),
  completed: z.boolean().optional(),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).nullable().optional(),
  sectionId: z.string().nullable().optional(),
  projectId: z.string().nullable().optional(),
  order: z.number().optional(),
});

router.patch("/:id", async (req: AuthedRequest, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  const existing = await prisma.task.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: "Not found" });

  const data: any = { ...d };
  if (d.dueDate !== undefined) data.dueDate = d.dueDate ? new Date(d.dueDate) : null;
  if (d.startDate !== undefined) data.startDate = d.startDate ? new Date(d.startDate) : null;
  if (d.completed !== undefined) data.completedAt = d.completed ? new Date() : null;

  const task = await prisma.task.update({ where: { id: req.params.id }, data, include: taskInclude });

  if (d.completed !== undefined && d.completed !== existing.completed) {
    await logActivity({ type: d.completed ? "TASK_COMPLETED" : "TASK_REOPENED", actorId: req.userId!, taskId: task.id, projectId: task.projectId || undefined });
    if (existing.creatorId !== req.userId && d.completed) {
      await notify({ recipientId: existing.creatorId, actorId: req.userId, type: "COMPLETED", message: `completed task: ${task.name}`, link: `/tasks/${task.id}` });
    }
  }
  if (d.assigneeId !== undefined && d.assigneeId !== existing.assigneeId) {
    await logActivity({ type: d.assigneeId ? "TASK_ASSIGNED" : "TASK_UNASSIGNED", actorId: req.userId!, taskId: task.id, projectId: task.projectId || undefined });
    if (d.assigneeId && d.assigneeId !== req.userId) {
      await notify({ recipientId: d.assigneeId, actorId: req.userId, type: "ASSIGNED", message: `assigned you a task: ${task.name}`, link: `/tasks/${task.id}` });
    }
  }
  if (d.dueDate !== undefined && String(d.dueDate) !== String(existing.dueDate)) {
    await logActivity({ type: "TASK_DUE_DATE_CHANGED", actorId: req.userId!, taskId: task.id, projectId: task.projectId || undefined, meta: { dueDate: d.dueDate } });
  }
  if (d.priority !== undefined && d.priority !== existing.priority) {
    await logActivity({ type: "TASK_PRIORITY_CHANGED", actorId: req.userId!, taskId: task.id, projectId: task.projectId || undefined, meta: { priority: d.priority } });
  }
  if (d.sectionId !== undefined && d.sectionId !== existing.sectionId) {
    await logActivity({ type: "TASK_MOVED_SECTION", actorId: req.userId!, taskId: task.id, projectId: task.projectId || undefined });
  }

  res.json(serializeTask(task));
});

router.delete("/:id", async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Reorder within/across sections (drag & drop)
router.post("/:id/move", async (req, res) => {
  const schema = z.object({ sectionId: z.string().nullable().optional(), order: z.number() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const task = await prisma.task.update({
    where: { id: req.params.id },
    data: { order: parsed.data.order, ...(parsed.data.sectionId !== undefined ? { sectionId: parsed.data.sectionId } : {}) },
    include: taskInclude,
  });
  res.json(serializeTask(task));
});

// Tags
router.post("/:id/tags", async (req: AuthedRequest, res) => {
  const schema = z.object({ tagId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  await prisma.taskTag.upsert({
    where: { taskId_tagId: { taskId: req.params.id, tagId: parsed.data.tagId } },
    update: {},
    create: { taskId: req.params.id, tagId: parsed.data.tagId },
  });
  await logActivity({ type: "TAG_ADDED", actorId: req.userId!, taskId: req.params.id });
  const task = await prisma.task.findUnique({ where: { id: req.params.id }, include: taskInclude });
  res.json(serializeTask(task));
});

router.delete("/:id/tags/:tagId", async (req: AuthedRequest, res) => {
  await prisma.taskTag.deleteMany({ where: { taskId: req.params.id, tagId: req.params.tagId } });
  await logActivity({ type: "TAG_REMOVED", actorId: req.userId!, taskId: req.params.id });
  const task = await prisma.task.findUnique({ where: { id: req.params.id }, include: taskInclude });
  res.json(serializeTask(task));
});

// Dependencies
router.post("/:id/dependencies", async (req: AuthedRequest, res) => {
  const schema = z.object({ dependsOnTaskId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  await prisma.taskDependency.upsert({
    where: { taskId_dependsOnTaskId: { taskId: req.params.id, dependsOnTaskId: parsed.data.dependsOnTaskId } },
    update: {},
    create: { taskId: req.params.id, dependsOnTaskId: parsed.data.dependsOnTaskId },
  });
  await logActivity({ type: "DEPENDENCY_ADDED", actorId: req.userId!, taskId: req.params.id });
  const task = await prisma.task.findUnique({ where: { id: req.params.id }, include: taskInclude });
  res.json(serializeTask(task));
});

router.delete("/:id/dependencies/:depId", async (req, res) => {
  await prisma.taskDependency.deleteMany({ where: { taskId: req.params.id, dependsOnTaskId: req.params.depId } });
  const task = await prisma.task.findUnique({ where: { id: req.params.id }, include: taskInclude });
  res.json(serializeTask(task));
});

// Follow / unfollow
router.post("/:id/follow", async (req: AuthedRequest, res) => {
  await prisma.taskFollower.upsert({
    where: { taskId_userId: { taskId: req.params.id, userId: req.userId! } },
    update: {},
    create: { taskId: req.params.id, userId: req.userId! },
  });
  res.json({ ok: true });
});
router.delete("/:id/follow", async (req: AuthedRequest, res) => {
  await prisma.taskFollower.deleteMany({ where: { taskId: req.params.id, userId: req.userId! } });
  res.json({ ok: true });
});

// Like / unlike
router.post("/:id/like", async (req: AuthedRequest, res) => {
  await prisma.like.upsert({
    where: { taskId_userId: { taskId: req.params.id, userId: req.userId! } },
    update: {},
    create: { taskId: req.params.id, userId: req.userId! },
  });
  res.json({ ok: true });
});
router.delete("/:id/like", async (req: AuthedRequest, res) => {
  await prisma.like.deleteMany({ where: { taskId: req.params.id, userId: req.userId! } });
  res.json({ ok: true });
});

// Custom field values
router.put("/:id/custom-fields/:fieldId", async (req, res) => {
  const schema = z.object({ value: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const val = await prisma.customFieldValue.upsert({
    where: { taskId_customFieldId: { taskId: req.params.id, customFieldId: req.params.fieldId } },
    update: { value: parsed.data.value },
    create: { taskId: req.params.id, customFieldId: req.params.fieldId, value: parsed.data.value },
  });
  res.json(val);
});

// Comments
router.post("/:id/comments", async (req: AuthedRequest, res) => {
  const schema = z.object({ body: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const comment = await prisma.comment.create({
    data: { body: parsed.data.body, taskId: req.params.id, authorId: req.userId! },
    include: { author: { select: { id: true, name: true, avatarColor: true } } },
  });
  await logActivity({ type: "COMMENT_ADDED", actorId: req.userId!, taskId: req.params.id, meta: { commentId: comment.id } });

  const followers = await prisma.taskFollower.findMany({ where: { taskId: req.params.id } });
  const task = await prisma.task.findUnique({ where: { id: req.params.id } });
  for (const f of followers) {
    if (f.userId !== req.userId) {
      await notify({ recipientId: f.userId, actorId: req.userId, type: "COMMENTED", message: `commented on: ${task?.name}`, link: `/tasks/${req.params.id}` });
    }
  }
  res.json(comment);
});

// Attachments (metadata only - URL based)
router.post("/:id/attachments", async (req: AuthedRequest, res) => {
  const schema = z.object({ fileName: z.string().min(1), url: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const attachment = await prisma.attachment.create({
    data: { fileName: parsed.data.fileName, url: parsed.data.url, taskId: req.params.id },
  });
  await logActivity({ type: "ATTACHMENT_ADDED", actorId: req.userId!, taskId: req.params.id, meta: { fileName: parsed.data.fileName } });
  res.json(attachment);
});

export default router;
