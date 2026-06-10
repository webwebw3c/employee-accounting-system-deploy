import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { asyncHandler } from '../middleware/asyncHandler';
import { validate } from '../middleware/validate';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';

const router = Router();
router.use(authMiddleware);

const createSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    grade: z.string().optional(),
    description: z.string().optional()
  })
});

const updateSchema = z.object({
  params: z.object({ id: z.string().regex(/^\d+$/) }),
  body: z.object({
    name: z.string().min(2).optional(),
    grade: z.string().optional(),
    description: z.string().optional()
  })
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const positions = await prisma.position.findMany({
      include: { _count: { select: { employees: true } } },
      orderBy: [{ name: 'asc' }, { grade: 'asc' }]
    });
    res.json(positions);
  })
);

router.post(
  '/',
  authorize('ADMIN', 'DIRECTOR'),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const position = await prisma.position.create({ data: req.body });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'POSITION',
      entityId: String(position.id),
      details: `Созана олжность ${position.name}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json(position);
  })
);

router.put(
  '/:id',
  authorize('ADMIN', 'DIRECTOR'),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const position = await prisma.position.update({ where: { id }, data: req.body });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'UPDATE',
      entity: 'POSITION',
      entityId: String(position.id),
      details: `Обновлена олжность ${position.name}`,
      ipAddress: getClientIp(req)
    });

    res.json(position);
  })
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const hasEmployees = await prisma.employee.count({ where: { positionId: id, deletedAt: null } });

    if (hasEmployees > 0) {
      return res.status(400).json({ message: 'Нельзя уалть олжность, которая спользуется сотрунка' });
    }

    const position = await prisma.position.delete({ where: { id } });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'DELETE',
      entity: 'POSITION',
      entityId: String(id),
      details: `Уалена олжность ${position.name}`,
      ipAddress: getClientIp(req)
    });

    res.json({ message: 'Должность уалена' });
  })
);

export default router;

