import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: AuthedRequest, res) => {
  const notifications = await prisma.notification.findMany({
    where: { recipientId: req.userId },
    include: { actor: { select: { id: true, name: true, avatarColor: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.json(notifications);
});

router.post("/:id/read", async (req: AuthedRequest, res) => {
  const notif = await prisma.notification.update({
    where: { id: req.params.id },
    data: { read: true },
  });
  res.json(notif);
});

router.post("/read-all", async (req: AuthedRequest, res) => {
  await prisma.notification.updateMany({ where: { recipientId: req.userId, read: false }, data: { read: true } });
  res.json({ ok: true });
});

export default router;
