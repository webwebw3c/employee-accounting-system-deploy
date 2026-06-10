import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();
router.use(authMiddleware);

const visibleRoles = ['ADMIN', 'DIRECTOR', 'EMPLOYEE'];

router.get(
  '/options',
  asyncHandler(async (_req, res) => {
    const [statuses, absenceTypes, schedules, roles, departments, positions] = await Promise.all([
      prisma.employeeStatus.findMany({ orderBy: { id: 'asc' } }),
      prisma.absenceType.findMany({ orderBy: { id: 'asc' } }),
      prisma.schedule.findMany({ orderBy: { id: 'asc' } }),
      prisma.role.findMany({ where: { name: { in: visibleRoles } }, orderBy: { id: 'asc' } }),
      prisma.department.findMany({ orderBy: { name: 'asc' } }),
      prisma.position.findMany({ orderBy: [{ name: 'asc' }, { grade: 'asc' }] })
    ]);

    res.json({ statuses, absenceTypes, schedules, roles, departments, positions, managers: [] });
  })
);

export default router;
