import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import departmentRoutes from './departmentRoutes';
import positionRoutes from './positionRoutes';
import employeeRoutes from './employeeRoutes';
import vacationRoutes from './vacationRoutes';
import dashboardRoutes from './dashboardRoutes';
import reportRoutes from './reportRoutes';
import auditRoutes from './auditRoutes';
import lookupRoutes from './lookupRoutes';
import leaveRequestRoutes from './leaveRequestRoutes';
import attendanceRoutes from './attendanceRoutes';
import invitationRoutes from './invitationRoutes';
import notificationRoutes from './notificationRoutes';
import myWorkspaceRoutes from './myWorkspaceRoutes';
import registrationRoutes from './registrationRoutes';
import testingRoutes from './testingRoutes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'employee-accounting-api' });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/departments', departmentRoutes);
router.use('/positions', positionRoutes);
router.use('/employees', employeeRoutes);
router.use('/vacations', vacationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/lookup', lookupRoutes);
router.use('/leave-requests', leaveRequestRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/invitations', invitationRoutes);
router.use('/tests', testingRoutes);
router.use('/notifications', notificationRoutes);
router.use('/my-workspace', myWorkspaceRoutes);
router.use('/register', registrationRoutes);

export default router;
