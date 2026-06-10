import { Router } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    res.json(notifications);
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);

    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.userId !== req.user!.id) {
      return res.status(403).json({ message: 'You can manage only your own notifications' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });

    res.json(updated);
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const result = await prisma.notification.updateMany({
      where: {
        userId: req.user!.id,
        isRead: false
      },
      data: { isRead: true }
    });

    res.json({ updated: result.count });
  })
);

router.delete(
  '/clear',
  asyncHandler(async (req, res) => {
    const result = await prisma.notification.deleteMany({
      where: { userId: req.user!.id }
    });

    res.json({ message: 'Notifications cleared', deleted: result.count });
  })
);

export default router;
