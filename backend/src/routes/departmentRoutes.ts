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
    code: z.string().min(2).max(10),
    description: z.string().optional()
  })
});

const updateSchema = z.object({
  params: z.object({ id: z.string().regex(/^\d+$/) }),
  body: z.object({
    name: z.string().min(2).optional(),
    code: z.string().min(2).max(10).optional(),
    description: z.string().optional()
  })
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const departments = await prisma.department.findMany({
      include: { _count: { select: { employees: true } } },
      orderBy: { name: 'asc' }
    });
    res.json(departments);
  })
);

router.post(
  '/',
  authorize('ADMIN', 'DIRECTOR'),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const department = await prisma.department.create({ data: req.body });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'DEPARTMENT',
      entityId: String(department.id),
      details: `Department created: ${department.name}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json(department);
  })
);

router.put(
  '/:id',
  authorize('ADMIN', 'DIRECTOR'),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const department = await prisma.department.update({
      where: { id },
      data: req.body
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'UPDATE',
      entity: 'DEPARTMENT',
      entityId: String(department.id),
      details: `Department updated: ${department.name}`,
      ipAddress: getClientIp(req)
    });

    res.json(department);
  })
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const hasEmployees = await prisma.employee.count({ where: { departmentId: id, deletedAt: null } });

    if (hasEmployees > 0) {
      return res.status(400).json({ message: 'Cannot delete a department that has employees' });
    }

    const department = await prisma.department.delete({ where: { id } });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'DELETE',
      entity: 'DEPARTMENT',
      entityId: String(id),
      details: `Department deleted: ${department.name}`,
      ipAddress: getClientIp(req)
    });

    res.json({ message: 'Department deleted' });
  })
);

export default router;

