import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getGroups,
  getPublicGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  joinByInviteCode,
  joinGroup,
  leaveGroup,
  getMembers,
  setAdmin,
  removeAdmin,
  removeMember,
  checkIn,
  updateContribution,
  updateRemindSetting,
  getMyStats
} from '../controllers/groupsController';

const router = Router();

// 所有路由需要认证
router.use(authenticate);

// 获取我的小组列表
router.get('/', getGroups);

// 获取公开小组列表
router.get('/public', getPublicGroups);

// 创建小组
router.post('/', createGroup);

// 通过邀请码加入小组
router.post('/join', joinByInviteCode);

// 获取小组详情
router.get('/:groupId', getGroupById);

// 更新小组信息
router.put('/:groupId', updateGroup);

// 解散小组
router.delete('/:groupId', deleteGroup);

// 申请加入小组
router.post('/:groupId/join', joinGroup);

// 退出小组
router.post('/:groupId/leave', leaveGroup);

// 获取小组成员列表
router.get('/:groupId/members', getMembers);

// 打卡
router.post('/:groupId/checkin', checkIn);

// 更新贡献值
router.post('/:groupId/contribution', updateContribution);

// 更新提醒设置
router.post('/:groupId/remind', updateRemindSetting);

// 获取我的统计
router.get('/:groupId/my-stats', getMyStats);

// 设置管理员
router.post('/:groupId/set-admin', setAdmin);

// 移除管理员
router.post('/:groupId/remove-admin', removeAdmin);

// 移除成员
router.post('/:groupId/remove-member', removeMember);

export default router;
