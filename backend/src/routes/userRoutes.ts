import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authorize } from '../middleware/authorize';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { hashPassword } from '../utils/password';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';

const router = Router();

router.use(authMiddleware);

const createUserSchema = z.object({
  body: z.object({
    fullName: z.string().min(3),
    username: z.string().min(3),
    email: z.string().email(),
    password: z.string().min(8),
    roleId: z.number().int().positive(),
    isActive: z.boolean().optional()
  })
});

const updateUserSchema = z.object({
  params: z.object({ id: z.string().regex(/^\d+$/) }),
  body: z.object({
    fullName: z.string().min(3).optional(),
    email: z.string().email().optional(),
    password: z.union([z.string().min(8), z.literal('')]).optional(),
    roleId: z.number().int().positive().optional(),
    isActive: z.boolean().optional()
  })
});

router.get(
  '/roles',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (_req, res) => {
    const roles = await prisma.role.findMany({
      where: { name: { in: ['ADMIN', 'DIRECTOR', 'EMPLOYEE'] } },
      orderBy: { name: 'asc' }
    });
    res.json(roles);
  })
);

router.get(
  '/',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      include: { role: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json(
      users.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        username: u.username,
        email: u.email,
        isActive: u.isActive,
        role: u.role,
        createdAt: u.createdAt
      }))
    );
  })
);

router.post(
  '/',
  authorize('ADMIN'),
  validate(createUserSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;
    const passwordHash = await hashPassword(payload.password);

    const user = await prisma.user.create({
      data: {
        fullName: payload.fullName,
        username: payload.username,
        email: payload.email,
        passwordHash,
        roleId: payload.roleId,
        isActive: payload.isActive ?? true
      },
      include: { role: true }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'USER',
      entityId: String(user.id),
      details: `Созан пользователь ${user.username}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json({
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      isActive: user.isActive,
      role: user.role
    });
  })
);

router.put(
  '/:id',
  authorize('ADMIN'),
  validate(updateUserSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const payload = req.body as {
      fullName?: string;
      email?: string;
      password?: string;
      roleId?: number;
      isActive?: boolean;
    };

    const updateData: Record<string, unknown> = {
      fullName: payload.fullName,
      email: payload.email,
      roleId: payload.roleId,
      isActive: payload.isActive
    };

    if (payload.password && payload.password.trim().length > 0) {
      updateData.passwordHash = await hashPassword(payload.password);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      include: { role: true }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'UPDATE',
      entity: 'USER',
      entityId: String(user.id),
      details: `Обновлен пользователь ${user.username}`,
      ipAddress: getClientIp(req)
    });

    res.json({
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      isActive: user.isActive,
      role: user.role
    });
  })
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const actorId = req.user!.id;

    if (id === actorId) {
      return res.status(400).json({ message: 'Нельзя удалить текущего пользователя' });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, fullName: true }
    });

    if (!targetUser) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.employee.updateMany({ where: { userId: id }, data: { userId: null } });
      await tx.employee.updateMany({ where: { managerUserId: id }, data: { managerUserId: null } });

      await tx.vacation.updateMany({ where: { approvedByUserId: id }, data: { approvedByUserId: null } });
      await tx.leaveRequest.updateMany({ where: { reviewedByUserId: id }, data: { reviewedByUserId: null } });

      await tx.invitation.updateMany({ where: { managerUserId: id }, data: { managerUserId: null } });
      await tx.invitation.updateMany({ where: { createdByUserId: id }, data: { createdByUserId: actorId } });

      await tx.auditLog.updateMany({ where: { userId: id }, data: { userId: null } });
      await tx.employmentHistory.updateMany({ where: { changedByUserId: id }, data: { changedByUserId: actorId } });

      await tx.attendanceRecord.deleteMany({ where: { userId: id } });
      await tx.notification.deleteMany({ where: { userId: id } });

      await tx.user.delete({ where: { id } });
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'DELETE',
      entity: 'USER',
      entityId: String(id),
      details: `Удален пользователь ${targetUser.username} (${targetUser.fullName})`,
      ipAddress: getClientIp(req)
    });

    res.json({ message: 'Пользователь удален' });
  })
);

export default router;

