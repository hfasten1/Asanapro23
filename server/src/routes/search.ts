import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { q, workspaceId } = req.query;
  if (!q || !workspaceId) return res.json({ tasks: [], projects: [] });
  const query = String(q);

  const [tasks, projects] = await Promise.all([
    prisma.task.findMany({
      where: {
        project: { workspaceId: String(workspaceId) },
        name: { contains: query },
      },
      include: { project: { select: { id: true, name: true, color: true } } },
      take: 20,
    }),
    prisma.project.findMany({
      where: { workspaceId: String(workspaceId), name: { contains: query } },
      take: 10,
    }),
  ]);

  res.json({ tasks, projects });
});

export default router;
