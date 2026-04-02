import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getPrivacySettings,
  updatePrivacySettings,
  resetPrivacySettings
} from '../controllers/privacyController';

const router = Router();

// 所有路由需要认证
router.use(authenticate);

// 获取隐私设置
router.get('/', getPrivacySettings);

// 更新隐私设置
router.put('/', updatePrivacySettings);

// 重置为默认设置
router.post('/reset', resetPrivacySettings);

export default router;
