import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { getDashboardStats } from '../services/dashboardService';

const router = Router();
router.use(authMiddleware);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const stats = await getDashboardStats();
    res.json(stats);
  })
);

export default router;
