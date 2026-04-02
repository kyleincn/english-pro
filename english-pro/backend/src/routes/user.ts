import { Router } from 'express';
import { updateProfile, getStats, getCalendar } from '../controllers/userController';
import { authenticate } from '../middleware/auth';

const router = Router();

// 所有用户路由都需要认证
router.use(authenticate);

router.put('/profile', updateProfile);
router.get('/stats', getStats);
router.get('/calendar', getCalendar);

export default router;
