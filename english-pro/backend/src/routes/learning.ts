import { Router } from 'express';
import { getTodayWords, submitLearning } from '../controllers/wordController';
import { authenticate } from '../middleware/auth';

const router = Router();

// 所有学习路由都需要认证
router.use(authenticate);

// 获取今日学习单词
router.get('/today', getTodayWords);

// 提交学习结果
router.post('/submit', submitLearning);

export default router;
