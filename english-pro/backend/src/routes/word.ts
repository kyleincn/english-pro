import { Router } from 'express';
import { 
  getWordsets, 
  getWordsetDetail, 
  getWords, 
  getWordDetail, 
  searchWords,
  getTodayWords,
  submitLearning
} from '../controllers/wordController';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

// 公开路由
router.get('/wordsets', getWordsets);
router.get('/wordsets/:id', getWordsetDetail);
router.get('/wordsets/:wordsetId/words', getWords);
router.get('/search', searchWords);
router.get('/:id', getWordDetail);

// 需要认证的路由
router.get('/learning/today', authenticate, getTodayWords);
router.post('/learning/submit', authenticate, submitLearning);

export default router;
