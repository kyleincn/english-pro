import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getDictationQuestions,
  submitDictation,
  getDictationHistory,
  getDictationStats
} from '../controllers/dictationController';

const router = Router();

// 获取听写题目
router.get('/questions', authenticate, getDictationQuestions);

// 提交听写结果
router.post('/submit', authenticate, submitDictation);

// 获取听写历史
router.get('/history', authenticate, getDictationHistory);

// 获取听写统计
router.get('/stats', authenticate, getDictationStats);

export default router;
