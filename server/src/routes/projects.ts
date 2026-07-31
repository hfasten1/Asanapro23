import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { logActivity, notify } from "../utils/activity";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { workspaceId } = req.query;
  if (!workspaceId) return res.status(400).json({ error: "workspaceId required" });
  const projects = await prisma.project.findMany({
    where: { workspaceId: String(workspaceId), isArchived: false },
    include: {
      _count: { select: { tasks: true } },
      members: { include: { user: { select: { id: true, name: true, avatarColor: true } } } },
      team: true,
    },
    orderBy: { createdAt: "asc" },
  });
  res.json(projects);
});

router.get("/:id", async (req, res) => {
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: {
      sections: { orderBy: { order: "asc" } },
      members: { include: { user: { select: { id: true, name: true, avatarColor: true, email: true } } } },
      customFields: { include: { customField: true }, orderBy: { order: "asc" } },
      team: true,
    },
  });
  if (!project) return res.status(404).json({ error: "Not found" });
  res.json({
    ...project,
    customFields: project.customFields.map((pf) => ({
      ...pf,
      customField: { ...pf.customField, options: JSON.parse(pf.customField.options) },
    })),
  });
});

router.post("/", async (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
    workspaceId: z.string(),
    teamId: z.string().optional(),
    defaultView: z.enum(["list", "board", "calendar"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const project = await prisma.project.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      color: parsed.data.color || "#4573D2",
      icon: parsed.data.icon || "list",
      workspaceId: parsed.data.workspaceId,
      teamId: parsed.data.teamId,
      defaultView: parsed.data.defaultView || "list",
      members: { create: { userId: req.userId!, role: "ADMIN" } },
      sections: {
        create: [{ name: "To do", order: 0 }, { name: "In progress", order: 1 }, { name: "Done", order: 2 }],
      },
    },
    include: { sections: true },
  });

  await logActivity({ type: "PROJECT_CREATED", actorId: req.userId!, projectId: project.id });
  res.json(project);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
    isArchived: z.boolean().optional(),
    isPublic: z.boolean().optional(),
    defaultView: z.enum(["list", "board", "calendar"]).optional(),
    dueDate: z.string().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { dueDate, ...rest } = parsed.data;
  const project = await prisma.project.update({
    where: { id: req.params.id },
    data: { ...rest, ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}) },
  });
  res.json(project);
});

router.delete("/:id", async (req, res) => {
  await prisma.project.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

router.post("/:id/members", async (req: AuthedRequest, res) => {
  const schema = z.object({ userId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const member = await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: req.params.id, userId: parsed.data.userId } },
    update: {},
    create: { projectId: req.params.id, userId: parsed.data.userId },
    include: { user: { select: { id: true, name: true, avatarColor: true } } },
  });
  await logActivity({ type: "MEMBER_ADDED", actorId: req.userId!, projectId: req.params.id, meta: { userId: parsed.data.userId } });
  await notify({ recipientId: parsed.data.userId, actorId: req.userId, type: "ADDED_TO_PROJECT", message: "added you to a project", link: `/projects/${req.params.id}` });
  res.json(member);
});

router.post("/:id/custom-fields", async (req, res) => {
  const schema = z.object({ customFieldId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const pf = await prisma.projectCustomField.create({
    data: { projectId: req.params.id, customFieldId: parsed.data.customFieldId },
    include: { customField: true },
  });
  res.json(pf);
});

// Sections
router.post("/:id/sections", async (req, res) => {
  const schema = z.object({ name: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const maxOrder = await prisma.section.aggregate({
    where: { projectId: req.params.id },
    _max: { order: true },
  });
  const section = await prisma.section.create({
    data: { name: parsed.data.name, projectId: req.params.id, order: (maxOrder._max.order ?? -1) + 1 },
  });
  res.json(section);
});

export default router;
