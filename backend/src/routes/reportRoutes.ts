import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import {
  convertToCsv,
  getActiveVacationsReport,
  getDismissedEmployeesReport,
  getEmployeesByDepartmentReport
} from '../services/reportService';
import { prisma } from '../config/prisma';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';

const router = Router();
router.use(authMiddleware);

router.get(
  '/employees-by-department',
  asyncHandler(async (req, res) => {
    const data = await getEmployeesByDepartmentReport();
    res.json(data);

    await prisma.reportMeta.create({
      data: {
        name: 'employees-by-department',
        format: 'json',
        generatedBy: req.user?.id,
        filtersJson: JSON.stringify(req.query)
      }
    });
  })
);

router.get(
  '/dismissed',
  asyncHandler(async (req, res) => {
    const data = await getDismissedEmployeesReport();
    res.json(data);

    await prisma.reportMeta.create({
      data: {
        name: 'dismissed',
        format: 'json',
        generatedBy: req.user?.id,
        filtersJson: JSON.stringify(req.query)
      }
    });
  })
);

router.get(
  '/active-vacations',
  asyncHandler(async (req, res) => {
    const data = await getActiveVacationsReport();
    res.json(data);

    await prisma.reportMeta.create({
      data: {
        name: 'active-vacations',
        format: 'json',
        generatedBy: req.user?.id,
        filtersJson: JSON.stringify(req.query)
      }
    });
  })
);

router.get(
  '/export/:type',
  asyncHandler(async (req, res) => {
    const type = req.params.type;

    let data: Record<string, unknown>[] = [];
    if (type === 'employees-by-department') {
      data = await getEmployeesByDepartmentReport();
    } else if (type === 'dismissed') {
      data = await getDismissedEmployeesReport();
    } else if (type === 'active-vacations') {
      data = await getActiveVacationsReport();
    } else {
      return res.status(400).json({ message: 'Незвестный тп отчета' });
    }

    const csv = convertToCsv(data);

    await prisma.reportMeta.create({
      data: {
        name: type,
        format: 'csv',
        generatedBy: req.user?.id,
        filtersJson: JSON.stringify(req.query)
      }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'EXPORT',
      entity: 'REPORT',
      entityId: type,
      details: `Экспорт отчета ${type} в CSV`,
      ipAddress: getClientIp(req)
    });

    res.header('Content-Type', 'text/csv; charset=utf-8');
    res.header('Content-Disposition', `attachment; filename=${type}.csv`);
    res.send(csv);
  })
);

router.get(
  '/history',
  asyncHandler(async (_req, res) => {
    const history = await prisma.reportMeta.findMany({ orderBy: { generatedAt: 'desc' }, take: 50 });
    res.json(history);
  })
);

export default router;
