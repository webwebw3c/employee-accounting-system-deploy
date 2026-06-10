import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { validate } from '../middleware/validate';
import { hashPassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { writeAuditLog } from '../services/auditService';

const router = Router();

const completeRegistrationSchema = z.object({
  body: z.object({
    token: z.string().min(8),
    username: z.string().min(3),
    password: z.string().min(8),
    gender: z.string().min(1),
    birthDate: z.string().min(8),
    phone: z.string().optional(),
    address: z.string().optional(),
    education: z.string().optional(),
    iin: z.string().optional(),
    photoUrl: z.string().url().optional().or(z.literal('')),
    referenceFaceSignature: z.string().optional(),
    employmentType: z.string().optional()
  })
});

router.get(
  '/validate/:token',
  asyncHandler(async (req, res) => {
    const token = String(req.params.token);

    const invitation = await prisma.invitation.findUnique({
      where: { token },
      include: { role: true, department: true, position: true }
    });

    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.isUsed) {
      return res.status(400).json({ message: 'Invitation already used' });
    }

    if (invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invitation expired' });
    }

    res.json(invitation);
  })
);

router.post(
  '/complete',
  validate(completeRegistrationSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof completeRegistrationSchema>['body'];

    const invitation = await prisma.invitation.findUnique({ where: { token: payload.token } });
    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.isUsed) {
      return res.status(400).json({ message: 'Invitation already used' });
    }

    if (invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invitation expired' });
    }

    const statusWorking = await prisma.employeeStatus.findUnique({ where: { id: 1 } });
    const scheduleDefault = await prisma.schedule.findFirst({ orderBy: { id: 'asc' } });

    if (!statusWorking) {
      return res.status(400).json({ message: 'Employee status with id=1 is missing' });
    }

    const passwordHash = await hashPassword(payload.password);

    const now = new Date();
    const year = now.getFullYear().toString().slice(2);
    const employeeCount = await prisma.employee.count();
    const personnelNumber = `EMP-${year}${String(employeeCount + 1).padStart(4, '0')}`;

    const user = await prisma.user.create({
      data: {
        fullName: invitation.fullName,
        username: payload.username,
        email: invitation.email,
        passwordHash,
        roleId: invitation.roleId
      },
      include: { role: true }
    });

    const nameParts = invitation.fullName.split(' ');

    const employee = await prisma.employee.create({
      data: {
        userId: user.id,
        managerUserId: invitation.managerUserId,
        personnelNumber,
        iin: payload.iin || null,
        lastName: nameParts[0] ?? invitation.fullName,
        firstName: nameParts[1] ?? '-',
        middleName: nameParts.slice(2).join(' ') || null,
        gender: payload.gender,
        birthDate: new Date(payload.birthDate),
        phone: payload.phone || null,
        email: invitation.email,
        address: payload.address || null,
        education: payload.education || null,
        workExperienceY: 0,
        hireDate: new Date(),
        employmentType: payload.employmentType || 'Full-time',
        photoUrl: payload.photoUrl || null,
        referenceFaceSignature: payload.referenceFaceSignature || null,
        departmentId: invitation.departmentId ?? 1,
        positionId: invitation.positionId ?? 1,
        statusId: statusWorking.id,
        scheduleId: scheduleDefault?.id ?? null
      }
    });

    await prisma.invitation.update({
      where: { id: invitation.id },
      data: {
        isUsed: true,
        usedAt: new Date()
      }
    });

    await prisma.employmentHistory.create({
      data: {
        employeeId: employee.id,
        changedByUserId: invitation.createdByUserId,
        changeType: 'HIRE',
        toDepartmentId: employee.departmentId,
        toPositionId: employee.positionId,
        toStatusId: employee.statusId,
        effectiveDate: new Date(),
        comment: 'Registered via invitation'
      }
    });

    await writeAuditLog({
      userId: user.id,
      action: 'REGISTER',
      entity: 'USER',
      entityId: String(user.id),
      details: `Self registration by invitation ${invitation.token}`,
      ipAddress: req.socket.remoteAddress ?? 'unknown'
    });

    const token = signToken({
      userId: user.id,
      username: user.username,
      role: user.role.name
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role.name,
        employeeId: employee.id
      }
    });
  })
);

export default router;
