import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.patch("/:id", async (req, res) => {
  const schema = z.object({ name: z.string().min(1).optional(), order: z.number().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const section = await prisma.section.update({ where: { id: req.params.id }, data: parsed.data });
  res.json(section);
});

router.delete("/:id", async (req, res) => {
  await prisma.section.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default router;
