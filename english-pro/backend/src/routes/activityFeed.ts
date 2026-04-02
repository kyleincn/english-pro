import { Router } from 'express';
import { authenticate, optionalAuth } from '../middleware/auth';
import {
  getActivityFeed,
  getFriendsActivities,
  getGroupActivities,
  getUserActivities,
  deleteActivity,
  getStats
} from '../controllers/activityFeedController';

const router = Router();

// 获取学习动态流
router.get('/', authenticate, getActivityFeed);

// 获取好友动态
router.get('/friends', authenticate, getFriendsActivities);

// 获取动态统计
router.get('/stats', authenticate, getStats);

// 获取小组动态（支持可选认证）
router.get('/group/:groupId', optionalAuth, getGroupActivities);

// 获取用户动态历史（公开接口）
router.get('/user/:userId', optionalAuth, getUserActivities);

// 删除动态
router.delete('/:activityId', authenticate, deleteActivity);

export default router;
