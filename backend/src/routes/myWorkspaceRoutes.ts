import { Router } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { role: true }
    });

    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.id, deletedAt: null },
      include: {
        department: true,
        position: true,
        status: true,
        schedule: true
      }
    });

    const notificationsUnread = await prisma.notification.count({
      where: { userId: req.user!.id, isRead: false }
    });

    const attendanceOpen = employee
      ? await prisma.attendanceRecord.findFirst({
          where: { employeeId: employee.id, status: 'IN_PROGRESS' },
          orderBy: { checkInAt: 'desc' }
        })
      : null;

    const leaveRequests = employee
      ? await prisma.leaveRequest.findMany({
          where: { employeeId: employee.id },
          include: { absenceType: true, reviewedBy: true },
          orderBy: { requestedAt: 'desc' },
          take: 10
        })
      : [];

    res.json({
      user,
      employee,
      notificationsUnread,
      attendanceOpen,
      leaveRequests
    });
  })
);

export default router;
