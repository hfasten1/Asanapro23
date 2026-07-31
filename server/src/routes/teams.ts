import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { workspaceId } = req.query;
  if (!workspaceId) return res.status(400).json({ error: "workspaceId required" });
  const teams = await prisma.team.findMany({
    where: { workspaceId: String(workspaceId) },
    include: { members: { include: { user: { select: { id: true, name: true, avatarColor: true } } } }, _count: { select: { projects: true } } },
  });
  res.json(teams);
});

router.post("/", async (req: AuthedRequest, res) => {
  const schema = z.object({ name: z.string().min(1), description: z.string().optional(), workspaceId: z.string(), color: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const team = await prisma.team.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      color: parsed.data.color || "#4573D2",
      workspaceId: parsed.data.workspaceId,
      members: { create: { userId: req.userId!, role: "ADMIN" } },
    },
  });
  res.json(team);
});

router.post("/:id/members", async (req, res) => {
  const schema = z.object({ userId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const member = await prisma.teamMember.upsert({
    where: { teamId_userId: { teamId: req.params.id, userId: parsed.data.userId } },
    update: {},
    create: { teamId: req.params.id, userId: parsed.data.userId },
  });
  res.json(member);
});

export default router;
