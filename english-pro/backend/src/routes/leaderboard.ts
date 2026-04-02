import { Router } from 'express';
import { getLeaderboard, getMyRank } from '../controllers/leaderboardController';
import { authenticate } from '../middleware/auth';

const router = Router();

// 所有排行榜路由都需要认证
router.use(authenticate);

// 获取排行榜（支持分页）
router.get('/', getLeaderboard);

// 获取当前用户排名
router.get('/me', getMyRank);

export default router;
