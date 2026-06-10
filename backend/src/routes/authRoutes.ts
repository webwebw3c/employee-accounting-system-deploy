import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { comparePassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';

const router = Router();

const loginSchema = z.object({
  body: z.object({
    username: z.string().min(3),
    password: z.string().min(6)
  })
});

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { username },
      include: { role: true, employeeProfile: { select: { id: true } } }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = signToken({
      userId: user.id,
      username: user.username,
      role: user.role.name
    });

    await writeAuditLog({
      userId: user.id,
      action: 'LOGIN',
      entity: 'AUTH',
      entityId: String(user.id),
      details: 'Successful sign-in',
      ipAddress: getClientIp(req)
    });

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role.name,
        employeeId: user.employeeProfile?.id ?? null
      }
    });
  })
);

router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { role: true, employeeProfile: true }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      isActive: user.isActive,
      role: user.role.name,
      employeeId: user.employeeProfile?.id ?? null
    });
  })
);

router.post(
  '/logout',
  authMiddleware,
  asyncHandler(async (req, res) => {
    await writeAuditLog({
      userId: req.user?.id,
      action: 'LOGOUT',
      entity: 'AUTH',
      entityId: String(req.user?.id ?? ''),
      details: 'Sign-out from system',
      ipAddress: getClientIp(req)
    });

    res.json({ message: 'Signed out successfully' });
  })
);

export default router;
