import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { workspaceId } = req.query;
  if (!workspaceId) return res.status(400).json({ error: "workspaceId required" });
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: String(workspaceId) },
    include: { user: { select: { id: true, name: true, email: true, avatarColor: true, jobTitle: true } } },
  });
  res.json(members.map((m) => m.user));
});

export default router;
