import { Router } from 'express';
import { register, login, getMe, sendVerificationCode, resetPassword, createGuestSession, convertGuestToUser } from '../controllers/authController';
import { authenticate, guestOnly } from '../middleware/auth';

const router = Router();

// 公开路由
router.post('/register', register);
router.post('/login', login);
router.post('/guest', createGuestSession);  // 创建游客会话
router.post('/send-code', sendVerificationCode);
router.post('/reset-password', resetPassword);

// 游客专用路由
router.post('/convert-guest', guestOnly, convertGuestToUser);  // 游客转换为正式用户

// 需要认证的路由
router.get('/me', authenticate, getMe);

export default router;
