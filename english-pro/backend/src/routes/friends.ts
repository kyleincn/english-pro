import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getFriends,
  getPendingRequests,
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  blockUser,
  unblockUser,
  removeFriend,
  getStats,
  createInviteCode,
  useInviteCode,
  getMyInviteCodes
} from '../controllers/friendsController';

const router = Router();

// 所有路由需要认证
router.use(authenticate);

// 获取好友列表
router.get('/', getFriends);

// 获取待处理申请
router.get('/requests', getPendingRequests);

// 获取好友统计
router.get('/stats', getStats);

// 搜索用户
router.get('/search', searchUsers);

// 发送好友申请
router.post('/request', sendFriendRequest);

// 接受好友申请
router.post('/requests/:friendshipId/accept', acceptFriendRequest);

// 拒绝好友申请
router.post('/requests/:friendshipId/reject', rejectFriendRequest);

// 删除好友
router.delete('/:friendId', removeFriend);

// 拉黑用户
router.post('/block', blockUser);

// 解除拉黑
router.post('/unblock', unblockUser);

// 创建邀请码
router.post('/invite-code', createInviteCode);

// 获取我的邀请码
router.get('/invite-codes', getMyInviteCodes);

// 使用邀请码
router.post('/use-invite-code', useInviteCode);

export default router;
