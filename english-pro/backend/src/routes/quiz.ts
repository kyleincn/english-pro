import { Router } from 'express';
import * as quizController from '../controllers/quizController';
import { authenticate } from '../middleware/auth';

const router = Router();

// 所有路由都需要认证
router.use(authenticate);

// 获取测验题目
router.get('/questions', quizController.getQuizQuestions);

// 提交测验结果
router.post('/submit', quizController.submitQuiz);

// 获取测验历史
router.get('/history', quizController.getQuizHistory);

// 获取测验统计
router.get('/stats', quizController.getQuizStats);

// 获取测验报告详情
router.get('/report/:id', quizController.getQuizReport);

export default router;
