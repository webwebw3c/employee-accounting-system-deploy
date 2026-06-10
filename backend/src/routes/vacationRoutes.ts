import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { asyncHandler } from '../middleware/asyncHandler';
import { validate } from '../middleware/validate';
import { parsePagination } from '../utils/pagination';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';

const router = Router();
router.use(authMiddleware);

const dateString = z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), {
  message: 'Некорректная ата'
});

const createSchema = z.object({
  body: z.object({
    employeeId: z.number().int().positive(),
    absenceTypeId: z.number().int().positive(),
    startDate: dateString,
    endDate: dateString,
    reason: z.string().optional(),
    approvedByUserId: z.number().int().positive().optional()
  })
});

const updateSchema = z.object({
  params: z.object({ id: z.string().regex(/^\d+$/) }),
  body: createSchema.shape.body.partial()
});

function buildOverlapWhere(id: number | null, employeeId: number, startDate: Date, endDate: Date): Prisma.VacationWhereInput {
  return {
    employeeId,
    ...(id ? { id: { not: id } } : {}),
    OR: [
      {
        startDate: { lte: endDate },
        endDate: { gte: startDate }
      }
    ]
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, pageSize, skip, take } = parsePagination(req.query as Record<string, unknown>);

    const search = String(req.query.search ?? '').trim();
    const employeeId = req.query.employeeId ? Number(req.query.employeeId) : undefined;
    const absenceTypeId = req.query.absenceTypeId ? Number(req.query.absenceTypeId) : undefined;

    const where: Prisma.VacationWhereInput = {
      employee: { deletedAt: null },
      ...(employeeId ? { employeeId } : {}),
      ...(absenceTypeId ? { absenceTypeId } : {}),
      ...(search
        ? {
            OR: [
              { employee: { firstName: { contains: search } } },
              { employee: { lastName: { contains: search } } },
              { employee: { personnelNumber: { contains: search } } },
              { absenceType: { name: { contains: search } } }
            ]
          }
        : {})
    };

    const [total, items] = await Promise.all([
      prisma.vacation.count({ where }),
      prisma.vacation.findMany({
        where,
        skip,
        take,
        include: {
          employee: { include: { department: true, position: true } },
          absenceType: true,
          approvedBy: true
        },
        orderBy: { startDate: 'desc' }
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

router.post(
  '/',
  authorize('ADMIN', 'DIRECTOR'),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;
    const startDate = new Date(payload.startDate);
    const endDate = new Date(payload.endDate);

    if (startDate > endDate) {
      return res.status(400).json({ message: 'Дата начала не ожет быть позже аты окончаня' });
    }

    const overlap = await prisma.vacation.count({
      where: buildOverlapWhere(null, payload.employeeId, startDate, endDate)
    });

    if (overlap > 0) {
      return res.status(409).json({ message: 'У сотрунка уже есть пересекающееся отсутстве в этот перо' });
    }

    const vacation = await prisma.vacation.create({
      data: {
        employeeId: payload.employeeId,
        absenceTypeId: payload.absenceTypeId,
        startDate,
        endDate,
        reason: payload.reason,
        approvedByUserId: payload.approvedByUserId ?? req.user?.id
      },
      include: {
        employee: true,
        absenceType: true,
        approvedBy: true
      }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'VACATION',
      entityId: String(vacation.id),
      details: `Добавлено отсутстве сотрунка ${vacation.employee.personnelNumber}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json(vacation);
  })
);

router.put(
  '/:id',
  authorize('ADMIN', 'DIRECTOR'),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);

    const existing = await prisma.vacation.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Запсь отсутствя не найена' });
    }

    const employeeId = req.body.employeeId ?? existing.employeeId;
    const absenceTypeId = req.body.absenceTypeId ?? existing.absenceTypeId;
    const startDate = req.body.startDate ? new Date(req.body.startDate) : existing.startDate;
    const endDate = req.body.endDate ? new Date(req.body.endDate) : existing.endDate;

    if (startDate > endDate) {
      return res.status(400).json({ message: 'Дата начала не ожет быть позже аты окончаня' });
    }

    const overlap = await prisma.vacation.count({
      where: buildOverlapWhere(id, employeeId, startDate, endDate)
    });

    if (overlap > 0) {
      return res.status(409).json({ message: 'Перо пересекается с ругой запсью отсутствя' });
    }

    const vacation = await prisma.vacation.update({
      where: { id },
      data: {
        employeeId,
        absenceTypeId,
        startDate,
        endDate,
        reason: req.body.reason,
        approvedByUserId: req.body.approvedByUserId ?? existing.approvedByUserId
      },
      include: { employee: true, absenceType: true, approvedBy: true }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'UPDATE',
      entity: 'VACATION',
      entityId: String(id),
      details: `Обновлена запсь отсутствя ${id}`,
      ipAddress: getClientIp(req)
    });

    res.json(vacation);
  })
);

router.delete(
  '/:id',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.vacation.delete({ where: { id } });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'DELETE',
      entity: 'VACATION',
      entityId: String(id),
      details: `Уалена запсь отсутствя ${id}`,
      ipAddress: getClientIp(req)
    });

    res.json({ message: 'Запсь уалена' });
  })
);

export default router;

