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

const dateString = z
  .string()
  .min(1, 'Укажите дату')
  .refine((value) => !Number.isNaN(new Date(value).getTime()), {
    message: 'Некорректная дата'
  });

const optionalIin = z
  .string()
  .regex(/^\d{12}$/, 'ИИН должен состоять ровно из 12 цифр')
  .optional()
  .or(z.literal(''));

const optionalPhoto = z
  .string()
  .refine(
    (value) => value === '' || /^https?:\/\//i.test(value) || /^data:image\/(png|jpe?g|webp);base64,/i.test(value),
    'Фото должно быть ссылкой http/https или снимком с камеры'
  )
  .optional();

const employeeBodySchema = z.object({
  userId: z.number().int().positive().optional(),
  managerUserId: z.number().int().positive().optional(),
  personnelNumber: z.string().min(3),
  iin: optionalIin,
  lastName: z.string().min(2),
  firstName: z.string().min(2),
  middleName: z.string().optional(),
  gender: z.string().min(1),
  birthDate: dateString,
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  education: z.string().optional(),
  workExperienceY: z.number().int().min(0),
  hireDate: dateString,
  dismissalDate: dateString.optional().or(z.literal('')),
  employmentType: z.string().min(2),
  photoUrl: optionalPhoto,
  referenceFaceSignature: z.string().optional(),
  note: z.string().optional(),
  departmentId: z.number().int().positive(),
  positionId: z.number().int().positive(),
  statusId: z.number().int().positive(),
  scheduleId: z.number().int().positive().optional()
});

const dateOrderMessage = 'Дата увольнения не может быть раньше даты приема';

const createSchema = z.object({
  body: employeeBodySchema.refine((value) => !value.dismissalDate || new Date(value.dismissalDate) >= new Date(value.hireDate), {
    path: ['dismissalDate'],
    message: dateOrderMessage
  })
});

const updateSchema = z.object({
  params: z.object({ id: z.string().regex(/^\d+$/) }),
  body: employeeBodySchema.partial().refine(
    (value) => !value.dismissalDate || !value.hireDate || new Date(value.dismissalDate) >= new Date(value.hireDate),
    {
      path: ['dismissalDate'],
      message: dateOrderMessage
    }
  )
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, pageSize, skip, take } = parsePagination(req.query as Record<string, unknown>);

    const search = String(req.query.search ?? '').trim();
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
    const positionId = req.query.positionId ? Number(req.query.positionId) : undefined;
    const statusId = req.query.statusId ? Number(req.query.statusId) : undefined;
    const employmentType = req.query.employmentType ? String(req.query.employmentType) : undefined;

    const sortByRaw = String(req.query.sortBy ?? 'createdAt');
    const sortOrder = String(req.query.sortOrder ?? 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';
    const allowedSortFields = ['createdAt', 'lastName', 'hireDate', 'personnelNumber'];
    const sortBy = allowedSortFields.includes(sortByRaw) ? sortByRaw : 'createdAt';

    const where: Prisma.EmployeeWhereInput = {
      deletedAt: null,
      ...(departmentId ? { departmentId } : {}),
      ...(positionId ? { positionId } : {}),
      ...(statusId ? { statusId } : {}),
      ...(employmentType ? { employmentType } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { middleName: { contains: search } },
              { iin: { contains: search } },
              { personnelNumber: { contains: search } },
              { department: { name: { contains: search } } },
              { position: { name: { contains: search } } }
            ]
          }
        : {})
    };

    const [total, items] = await Promise.all([
      prisma.employee.count({ where }),
      prisma.employee.findMany({
        where,
        skip,
        take,
        include: {
          department: true,
          position: true,
          status: true,
          schedule: true,
          manager: { select: { id: true, fullName: true, username: true } },
          userAccount: { select: { id: true, username: true, email: true } }
        },
        orderBy: { [sortBy]: sortOrder }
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

router.get(
  '/structure',
  asyncHandler(async (_req, res) => {
    const departments = await prisma.department.findMany({
      include: {
        employees: {
          where: { deletedAt: null },
          include: {
            position: true,
            status: true,
            manager: { select: { id: true, fullName: true } }
          },
          orderBy: { lastName: 'asc' }
        }
      },
      orderBy: { name: 'asc' }
    });

    res.json(departments);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const employee = await prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: {
        department: true,
        position: true,
        status: true,
        schedule: true,
        manager: { select: { id: true, fullName: true, username: true } },
        userAccount: { select: { id: true, username: true, email: true } },
        histories: {
          include: {
            changedBy: { include: { role: true } },
            fromDepartment: true,
            toDepartment: true,
            fromPosition: true,
            toPosition: true,
            toStatus: true
          },
          orderBy: { effectiveDate: 'desc' }
        },
        vacations: {
          include: { absenceType: true, approvedBy: true },
          orderBy: { startDate: 'desc' }
        },
        leaveRequests: {
          include: { absenceType: true, reviewedBy: true },
          orderBy: { requestedAt: 'desc' }
        },
        attendanceRecords: {
          orderBy: { checkInAt: 'desc' },
          take: 20
        }
      }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Сотрунк не найен' });
    }

    res.json(employee);
  })
);

router.post(
  '/',
  authorize('ADMIN', 'DIRECTOR'),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;

    const employee = await prisma.employee.create({
      data: {
        userId: payload.userId ?? null,
        managerUserId: null,
        personnelNumber: payload.personnelNumber,
        iin: payload.iin || null,
        lastName: payload.lastName,
        firstName: payload.firstName,
        middleName: payload.middleName || null,
        gender: payload.gender,
        birthDate: new Date(payload.birthDate),
        phone: payload.phone || null,
        email: payload.email || null,
        address: payload.address || null,
        education: payload.education || null,
        workExperienceY: payload.workExperienceY,
        hireDate: new Date(payload.hireDate),
        dismissalDate: payload.dismissalDate ? new Date(payload.dismissalDate) : null,
        employmentType: payload.employmentType,
        photoUrl: payload.photoUrl || null,
        referenceFaceSignature: payload.referenceFaceSignature || null,
        note: payload.note || null,
        departmentId: payload.departmentId,
        positionId: payload.positionId,
        statusId: payload.statusId,
        scheduleId: payload.scheduleId ?? null
      },
      include: {
        department: true,
        position: true,
        status: true,
        schedule: true,
        manager: { select: { id: true, fullName: true, username: true } },
        userAccount: { select: { id: true, username: true, email: true } }
      }
    });

    await prisma.employmentHistory.create({
      data: {
        employeeId: employee.id,
        changedByUserId: req.user!.id,
        changeType: 'HIRE',
        toDepartmentId: employee.departmentId,
        toPositionId: employee.positionId,
        toStatusId: employee.statusId,
        effectiveDate: new Date(payload.hireDate),
        comment: 'Созана карточка сотрунка'
      }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'EMPLOYEE',
      entityId: String(employee.id),
      details: `Созан сотрунк ${employee.lastName} ${employee.firstName}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json(employee);
  })
);

router.put(
  '/:id',
  authorize('ADMIN', 'DIRECTOR'),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const payload = req.body as any;

    const existing = await prisma.employee.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      return res.status(404).json({ message: 'Сотрунк не найен' });
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        userId: payload.userId,
        managerUserId: null,
        personnelNumber: payload.personnelNumber,
        iin: payload.iin === '' ? null : payload.iin,
        lastName: payload.lastName,
        firstName: payload.firstName,
        middleName: payload.middleName,
        gender: payload.gender,
        birthDate: payload.birthDate ? new Date(payload.birthDate) : undefined,
        phone: payload.phone,
        email: payload.email,
        address: payload.address,
        education: payload.education,
        workExperienceY: payload.workExperienceY,
        hireDate: payload.hireDate ? new Date(payload.hireDate) : undefined,
        dismissalDate: payload.dismissalDate ? new Date(payload.dismissalDate) : payload.dismissalDate === '' ? null : undefined,
        employmentType: payload.employmentType,
        photoUrl: payload.photoUrl,
        referenceFaceSignature: payload.referenceFaceSignature,
        note: payload.note,
        departmentId: payload.departmentId,
        positionId: payload.positionId,
        statusId: payload.statusId,
        scheduleId: payload.scheduleId
      },
      include: {
        department: true,
        position: true,
        status: true,
        schedule: true,
        manager: { select: { id: true, fullName: true, username: true } },
        userAccount: { select: { id: true, username: true, email: true } }
      }
    });

    const departmentChanged = payload.departmentId && payload.departmentId !== existing.departmentId;
    const positionChanged = payload.positionId && payload.positionId !== existing.positionId;
    const statusChanged = payload.statusId && payload.statusId !== existing.statusId;

    if (departmentChanged || positionChanged || statusChanged) {
      await prisma.employmentHistory.create({
        data: {
          employeeId: id,
          changedByUserId: req.user!.id,
          changeType: departmentChanged || positionChanged ? 'TRANSFER' : 'STATUS_CHANGE',
          fromDepartmentId: existing.departmentId,
          toDepartmentId: updated.departmentId,
          fromPositionId: existing.positionId,
          toPositionId: updated.positionId,
          fromStatusId: existing.statusId,
          toStatusId: updated.statusId,
          effectiveDate: new Date(),
          comment: 'зенене каровых анных з нтерфейса'
        }
      });
    }

    await writeAuditLog({
      userId: req.user?.id,
      action: 'UPDATE',
      entity: 'EMPLOYEE',
      entityId: String(id),
      details: `Обновлен сотрунк ${updated.lastName} ${updated.firstName}`,
      ipAddress: getClientIp(req)
    });

    res.json(updated);
  })
);

router.delete(
  '/:id',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);

    const employee = await prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: { status: true }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Сотрудник не найден' });
    }

    const dismissedStatus = await prisma.employeeStatus.findUnique({ where: { id: 3 } });

    await prisma.$transaction(async (tx) => {
      await tx.vacation.deleteMany({ where: { employeeId: id } });
      await tx.leaveRequest.deleteMany({ where: { employeeId: id } });
      await tx.attendanceRecord.deleteMany({ where: { employeeId: id } });

      await tx.employee.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          dismissalDate: employee.dismissalDate ?? new Date(),
          statusId: dismissedStatus?.id ?? employee.statusId
        }
      });

      await tx.employmentHistory.create({
        data: {
          employeeId: id,
          changedByUserId: req.user!.id,
          changeType: 'DISMISSAL',
          fromDepartmentId: employee.departmentId,
          toDepartmentId: employee.departmentId,
          fromPositionId: employee.positionId,
          toPositionId: employee.positionId,
          fromStatusId: employee.statusId,
          toStatusId: dismissedStatus?.id ?? employee.statusId,
          effectiveDate: new Date(),
          comment: 'Сотрудник удален из активного учета, связанные записи очищены'
        }
      });
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'DELETE',
      entity: 'EMPLOYEE',
      entityId: String(id),
      details: `Удален сотрудник ${employee.lastName} ${employee.firstName} (включая отпуска, заявки и посещаемость)`,
      ipAddress: getClientIp(req)
    });

    res.json({ message: 'Сотрудник удален из учета' });
  })
);

export default router;

