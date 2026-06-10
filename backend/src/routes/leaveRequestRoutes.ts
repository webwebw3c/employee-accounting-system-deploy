import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { writeAuditLog } from '../services/auditService';
import { createNotification, notifyByRoles } from '../services/notificationService';
import { getClientIp } from '../utils/network';

const router = Router();
router.use(authMiddleware);

const createSchema = z.object({
  body: z.object({
    absenceTypeId: z.number().int().positive(),
    startDate: z.string().min(8),
    endDate: z.string().min(8),
    reason: z.string().optional()
  })
});

const reviewSchema = z.object({
  params: z.object({ id: z.string().regex(/^\d+$/) }),
  body: z.object({
    decision: z.enum(['APPROVE', 'REJECT']),
    reviewComment: z.string().optional()
  })
});

function canManageEmployee(currentRole: string) {
  return currentRole === 'ADMIN' || currentRole === 'DIRECTOR';
}

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.id, deletedAt: null },
      select: { id: true }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Сотрунк, связанный с учетной запсью, не найен' });
    }

    const requests = await prisma.leaveRequest.findMany({
      where: { employeeId: employee.id },
      include: {
        absenceType: true,
        reviewedBy: { include: { role: true } }
      },
      orderBy: { requestedAt: 'desc' }
    });

    res.json(requests);
  })
);

router.post(
  '/my',
  authorize('EMPLOYEE', 'DIRECTOR', 'ADMIN'),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;

    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.id, deletedAt: null }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Сотрунк не найен' });
    }

    const startDate = new Date(payload.startDate);
    const endDate = new Date(payload.endDate);

    if (startDate > endDate) {
      return res.status(400).json({ message: 'Дата начала не ожет быть позже аты окончаня' });
    }

    const request = await prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        absenceTypeId: payload.absenceTypeId,
        startDate,
        endDate,
        reason: payload.reason
      },
      include: {
        employee: true,
        absenceType: true
      }
    });

    await notifyByRoles(['ADMIN', 'DIRECTOR'], {
      title: 'Заявка сотрунка',
      message: `Новая заявка #${request.id} (${request.absenceType.name})`,
      link: '/leave-requests'
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'LEAVE_REQUEST',
      entityId: String(request.id),
      details: `Созана заявка на отсутстве ${request.absenceType.name}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json(request);
  })
);

router.get(
  '/pending',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const where = { status: 'PENDING' as const, employee: { deletedAt: null } };

    const requests = await prisma.leaveRequest.findMany({
      where,
      include: {
        employee: {
          include: {
            department: true,
            position: true
          }
        },
        absenceType: true
      },
      orderBy: { requestedAt: 'asc' }
    });

    res.json(requests);
  })
);

router.patch(
  '/:id/review',
  authorize('ADMIN', 'DIRECTOR'),
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const payload = req.body;

    const request = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: true,
        absenceType: true
      }
    });

    if (!request) {
      return res.status(404).json({ message: 'Заявка не найена' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ message: 'Заявка уже обработана' });
    }

    if (!canManageEmployee(req.user!.role)) {
      return res.status(403).json({ message: 'Неостаточно прав ля согласованя этой заявк' });
    }

    const reviewed = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status: payload.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        reviewedAt: new Date(),
        reviewedByUserId: req.user!.id,
        reviewComment: payload.reviewComment
      },
      include: {
        employee: true,
        absenceType: true,
        reviewedBy: true
      }
    });

    if (payload.decision === 'APPROVE') {
      await prisma.vacation.create({
        data: {
          employeeId: reviewed.employeeId,
          absenceTypeId: reviewed.absenceTypeId,
          startDate: reviewed.startDate,
          endDate: reviewed.endDate,
          reason: reviewed.reason,
          approvedByUserId: req.user!.id
        }
      });

      const now = new Date();
      if (reviewed.startDate <= now && reviewed.endDate >= now) {
        const statusId = reviewed.absenceType.code === 'SICK' ? 4 : 2;
        const status = await prisma.employeeStatus.findUnique({ where: { id: statusId } });
        if (status) {
          await prisma.employee.update({
            where: { id: reviewed.employeeId },
            data: { statusId: status.id }
          });
        }
      }
    }

    const decisionText = payload.decision === 'APPROVE' ? 'ообрена' : 'отклонена';

    if (reviewed.employee.userId) {
      await createNotification({
        userId: reviewed.employee.userId,
        title: 'Решене по заявке',
        message: `Ваша заявка на ${reviewed.absenceType.name} ${decisionText}`,
        link: '/my-workspace'
      });
    }

    await writeAuditLog({
      userId: req.user?.id,
      action: payload.decision,
      entity: 'LEAVE_REQUEST',
      entityId: String(reviewed.id),
      details: `Заявка #${reviewed.id} ${decisionText}`,
      ipAddress: getClientIp(req)
    });

    res.json(reviewed);
  })
);

export default router;

