import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: AuthedRequest, res) => {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: req.userId },
    include: { workspace: true },
  });
  res.json(memberships.map((m) => m.workspace));
});

router.post("/", async (req: AuthedRequest, res) => {
  const schema = z.object({ name: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const workspace = await prisma.workspace.create({
    data: {
      name: parsed.data.name,
      members: { create: { userId: req.userId!, role: "ADMIN" } },
    },
  });
  res.json(workspace);
});

router.get("/:id/members", async (req, res) => {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: req.params.id },
    include: { user: { select: { id: true, name: true, email: true, avatarColor: true } } },
  });
  res.json(members);
});

router.post("/:id/members", async (req: AuthedRequest, res) => {
  const schema = z.object({ email: z.string().email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) return res.status(404).json({ error: "No user with that email" });

  const member = await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: req.params.id, userId: user.id } },
    update: {},
    create: { workspaceId: req.params.id, userId: user.id, role: "MEMBER" },
    include: { user: { select: { id: true, name: true, email: true, avatarColor: true } } },
  });
  res.json(member);
});

router.get("/:id/tags", async (req, res) => {
  const tags = await prisma.tag.findMany({ where: { workspaceId: req.params.id } });
  res.json(tags);
});

router.post("/:id/tags", async (req, res) => {
  const schema = z.object({ name: z.string().min(1), color: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const tag = await prisma.tag.create({
    data: { name: parsed.data.name, color: parsed.data.color || "#4573D2", workspaceId: req.params.id },
  });
  res.json(tag);
});

router.get("/:id/custom-fields", async (req, res) => {
  const fields = await prisma.customField.findMany({ where: { workspaceId: req.params.id } });
  res.json(fields.map((f) => ({ ...f, options: JSON.parse(f.options) })));
});

router.post("/:id/custom-fields", async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    type: z.enum(["TEXT", "NUMBER", "SINGLE_SELECT", "MULTI_SELECT", "DATE"]),
    options: z.array(z.string()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const field = await prisma.customField.create({
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      options: JSON.stringify(parsed.data.options || []),
      workspaceId: req.params.id,
    },
  });
  res.json({ ...field, options: JSON.parse(field.options) });
});

export default router;
