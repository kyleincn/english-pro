import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getChallenges,
  getPendingChallenges,
  getActiveChallenges,
  getChallengeById,
  createChallenge,
  acceptChallenge,
  declineChallenge,
  cancelChallenge,
  updateProgress,
  settleChallenge,
  getStats,
  getStreak
} from '../controllers/challengesController';

const router = Router();

// 所有路由需要认证
router.use(authenticate);

// 获取挑战列表
router.get('/', getChallenges);

// 获取待处理挑战
router.get('/pending', getPendingChallenges);

// 获取进行中挑战
router.get('/active', getActiveChallenges);

// 获取挑战统计
router.get('/stats', getStats);

// 获取连胜信息
router.get('/streak', getStreak);

// 获取挑战详情
router.get('/:challengeId', getChallengeById);

// 发起挑战
router.post('/', createChallenge);

// 接受挑战
router.post('/:challengeId/accept', acceptChallenge);

// 拒绝挑战
router.post('/:challengeId/decline', declineChallenge);

// 取消挑战
router.post('/:challengeId/cancel', cancelChallenge);

// 更新进度
router.post('/:challengeId/progress', updateProgress);

// 结算挑战
router.post('/:challengeId/settle', settleChallenge);

export default router;
