import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';
import { getPublicAppUrl } from '../utils/publicUrl';

const router = Router();
router.use(authMiddleware, authorize('ADMIN', 'DIRECTOR'));

const createSchema = z.object({
  body: z.object({
    email: z.string().email(),
    fullName: z.string().min(3),
    roleId: z.number().int().positive().optional(),
    departmentId: z.number().int().positive().optional(),
    positionId: z.number().int().positive().optional(),
    expiresInDays: z.number().int().min(1).max(90).optional()
  })
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const invitations = await prisma.invitation.findMany({
      include: {
        role: true,
        department: true,
        position: true,
        manager: true,
        createdBy: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(invitations);
  })
);

router.post(
  '/',
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof createSchema>['body'];

    const employeeRole = await prisma.role.findFirst({ where: { name: 'EMPLOYEE' } });
    if (!employeeRole && !payload.roleId) {
      return res.status(400).json({ message: 'Default role EMPLOYEE is missing. Please seed roles first.' });
    }

    const token = crypto.randomBytes(16).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + (payload.expiresInDays ?? 14) * 24 * 60 * 60 * 1000);

    const invitation = await prisma.invitation.create({
      data: {
        token,
        email: payload.email,
        fullName: payload.fullName,
        roleId: payload.roleId ?? employeeRole!.id,
        departmentId: payload.departmentId,
        positionId: payload.positionId,
        managerUserId: null,
        expiresAt,
        createdByUserId: req.user!.id
      },
      include: {
        role: true,
        department: true,
        position: true,
        manager: true
      }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'INVITATION',
      entityId: String(invitation.id),
      details: `Invitation created for ${invitation.email}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json({
      ...invitation,
      registrationLink: `${getPublicAppUrl(req)}/register?token=${invitation.token}`
    });
  })
);

export default router;

