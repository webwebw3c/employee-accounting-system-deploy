import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();
router.use(authMiddleware, authorize('ADMIN', 'DIRECTOR'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20)));
    const skip = (page - 1) * pageSize;

    const [total, items] = await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.findMany({
        skip,
        take: pageSize,
        include: { user: { include: { role: true } } },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    res.json({
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  })
);

router.delete(
  '/clear',
  authorize('ADMIN'),
  asyncHandler(async (_req, res) => {
    const result = await prisma.auditLog.deleteMany({});
    res.json({ message: 'Журнал аудита очищен', deleted: result.count });
  })
);

export default router;

