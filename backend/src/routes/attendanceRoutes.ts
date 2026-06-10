import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { writeAuditLog } from '../services/auditService';
import { createNotification, notifyByRoles } from '../services/notificationService';
import { compareFaceSignatures } from '../utils/faceSignature';
import { getClientIp } from '../utils/network';

const router = Router();
router.use(authMiddleware);

const checkInSchema = z.object({
  body: z.object({
    checkInPhotoUrl: z.string().url().optional().or(z.literal('')),
    faceSignature: z.string().min(6),
    location: z.string().optional()
  })
});

const checkOutSchema = z.object({
  body: z.object({
    checkOutPhotoUrl: z.string().url().optional().or(z.literal(''))
  })
});

function todayBoundaries() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return { start, end };
}

router.post(
  '/check-in',
  authorize('EMPLOYEE', 'DIRECTOR', 'ADMIN'),
  validate(checkInSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;

    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.id, deletedAt: null }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee card not found for current user' });
    }

    const openRecord = await prisma.attendanceRecord.findFirst({
      where: {
        employeeId: employee.id,
        status: 'IN_PROGRESS'
      },
      orderBy: { checkInAt: 'desc' }
    });

    if (openRecord) {
      return res.status(400).json({ message: 'You are already checked in and have not checked out yet' });
    }

    const comparison = compareFaceSignatures(employee.referenceFaceSignature, payload.faceSignature);
    const strictMode = Boolean(employee.referenceFaceSignature);

    if (strictMode && !comparison.passed) {
      await prisma.attendanceRecord.create({
        data: {
          employeeId: employee.id,
          userId: req.user!.id,
          checkInAt: new Date(),
          checkInPhotoUrl: payload.checkInPhotoUrl || null,
          checkInFaceSignature: payload.faceSignature,
          verificationScore: comparison.score,
          verificationPassed: false,
          verificationMethod: 'FACE_SIGNATURE',
          location: payload.location,
          status: 'REJECTED'
        }
      });

      await notifyByRoles(['ADMIN', 'DIRECTOR'], {
        title: 'Biometric verification failed',
        message: `Employee ${employee.lastName} ${employee.firstName} failed face verification`,
        link: '/attendance'
      });

      await writeAuditLog({
        userId: req.user?.id,
        action: 'CHECK_IN_REJECTED',
        entity: 'ATTENDANCE',
        entityId: String(employee.id),
        details: `Face verification failed. score=${comparison.score}`,
        ipAddress: getClientIp(req)
      });

      return res.status(403).json({
        message: 'Face verification failed. Contact administrator or director.',
        verification: comparison
      });
    }

    const record = await prisma.attendanceRecord.create({
      data: {
        employeeId: employee.id,
        userId: req.user!.id,
        checkInAt: new Date(),
        checkInPhotoUrl: payload.checkInPhotoUrl || null,
        checkInFaceSignature: payload.faceSignature,
        verificationScore: comparison.score,
        verificationPassed: comparison.passed || !strictMode,
        verificationMethod: strictMode ? 'FACE_SIGNATURE' : 'NO_REFERENCE',
        location: payload.location,
        status: 'IN_PROGRESS'
      }
    });

    await createNotification({
      userId: req.user!.id,
      title: 'Check-in completed',
      message: 'You have been marked as present at work.',
      link: '/my-workspace'
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CHECK_IN',
      entity: 'ATTENDANCE',
      entityId: String(record.id),
      details: `Employee checked in. score=${comparison.score}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json(record);
  })
);

router.post(
  '/check-out',
  authorize('EMPLOYEE', 'DIRECTOR', 'ADMIN'),
  validate(checkOutSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;

    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.id, deletedAt: null }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee card not found' });
    }

    const openRecord = await prisma.attendanceRecord.findFirst({
      where: {
        employeeId: employee.id,
        status: 'IN_PROGRESS'
      },
      orderBy: { checkInAt: 'desc' }
    });

    if (!openRecord) {
      return res.status(400).json({ message: 'No active attendance session to check out' });
    }

    const closed = await prisma.attendanceRecord.update({
      where: { id: openRecord.id },
      data: {
        checkOutAt: new Date(),
        checkOutPhotoUrl: payload.checkOutPhotoUrl || null,
        status: 'COMPLETED'
      }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CHECK_OUT',
      entity: 'ATTENDANCE',
      entityId: String(closed.id),
      details: 'Employee completed workday',
      ipAddress: getClientIp(req)
    });

    res.json(closed);
  })
);

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const employee = await prisma.employee.findFirst({ where: { userId: req.user!.id, deletedAt: null } });
    if (!employee) {
      return res.status(404).json({ message: 'Employee card not found' });
    }

    const records = await prisma.attendanceRecord.findMany({
      where: { employeeId: employee.id },
      orderBy: { checkInAt: 'desc' },
      take: 30
    });

    res.json(records);
  })
);

router.get(
  '/today',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const { start, end } = todayBoundaries();

    const employees = await prisma.employee.findMany({
      where: { deletedAt: null },
      include: {
        department: true,
        position: true,
        attendanceRecords: {
          where: {
            checkInAt: {
              gte: start,
              lte: end
            }
          },
          orderBy: { checkInAt: 'desc' },
          take: 1
        }
      },
      orderBy: [{ department: { name: 'asc' } }, { lastName: 'asc' }]
    });

    res.json(
      employees.map((employee) => {
        const lastRecord = employee.attendanceRecords[0];
        return {
          id: employee.id,
          personnelNumber: employee.personnelNumber,
          fullName: `${employee.lastName} ${employee.firstName} ${employee.middleName ?? ''}`.trim(),
          department: employee.department.name,
          position: employee.position.name,
          attendanceState: !lastRecord
            ? 'ABSENT'
            : lastRecord.status === 'IN_PROGRESS'
              ? 'AT_WORK'
              : lastRecord.status === 'COMPLETED'
                ? 'LEFT'
                : 'REJECTED',
          lastRecord
        };
      })
    );
  })
);

export default router;

