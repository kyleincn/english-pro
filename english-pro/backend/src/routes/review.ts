import { Router } from 'express';
import { 
  getReviewOverview, 
  getDueWords, 
  submitReview,
  submitBatchReview
} from '../controllers/reviewController';
import { authenticate } from '../middleware/auth';

const router = Router();

// 所有复习路由都需要认证
router.use(authenticate);

// 获取复习概览
router.get('/overview', getReviewOverview);

// 获取待复习单词
router.get('/due', getDueWords);

// 提交复习结果
router.post('/submit', submitReview);

// 批量提交复习结果
router.post('/batch-submit', submitBatchReview);

export default router;
