import { Request, Response } from 'express';
import * as StudyGroupModel from '../models/StudyGroup';
import { createCheckinActivity } from '../models/ActivityFeed';

// =============================================
// 获取用户的小组列表
// =============================================
export const getGroups = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const groups = await StudyGroupModel.findByUserId(userId);

    // 为每个小组计算目标状态
    const groupsWithGoalStatus = await Promise.all(
      groups.map(async (group) => {
        const goalInfo = await StudyGroupModel.calculateGoalStatus(group.id);
        return { ...group, ...goalInfo };
      })
    );

    res.json({
      groups: groupsWithGoalStatus,
      total: groups.length
    });
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取公开小组列表
// =============================================
export const getPublicGroups = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { limit = '20', offset = '0' } = req.query;

    const groups = await StudyGroupModel.findPublic(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      groups,
      total: groups.length
    });
  } catch (error) {
    console.error('Get public groups error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取小组详情
// =============================================
export const getGroupById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    const group = await StudyGroupModel.findById(groupIdNum);
    if (!group) {
      res.status(404).json({ message: 'Group not found' });
      return;
    }

    // 获取成员角色
    const role = await StudyGroupModel.getMemberRole(groupIdNum, userId);
    if (!role) {
      res.status(403).json({ message: 'You are not a member of this group' });
      return;
    }

    // 计算目标状态
    const goalInfo = await StudyGroupModel.calculateGoalStatus(groupIdNum);

    res.json({
      ...group,
      ...goalInfo,
      userRole: role
    });
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 创建小组
// =============================================
export const createGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { name, description, goalType, goalTarget, visibility, maxMembers } = req.body;

    if (!name) {
      res.status(400).json({ message: 'Group name is required' });
      return;
    }

    // 验证可见性
    if (visibility && !['public', 'private'].includes(visibility)) {
      res.status(400).json({ message: 'Invalid visibility' });
      return;
    }

    // 验证目标类型
    if (goalType && !['words', 'days', 'accuracy'].includes(goalType)) {
      res.status(400).json({ message: 'Invalid goal type' });
      return;
    }

    const group = await StudyGroupModel.create({
      name,
      description,
      ownerId: userId,
      goalType,
      goalTarget: goalTarget ? parseInt(goalTarget) : undefined,
      visibility,
      maxMembers: maxMembers ? parseInt(maxMembers) : 50
    });

    res.status(201).json({
      message: 'Group created successfully',
      group
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 更新小组信息
// =============================================
export const updateGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;
    const { name, description, goalType, goalTarget, visibility, maxMembers } = req.body;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    // 检查是否为群主
    const role = await StudyGroupModel.getMemberRole(groupIdNum, userId);
    if (role !== 'owner') {
      res.status(403).json({ message: 'Only the owner can update group settings' });
      return;
    }

    // 验证可见性
    if (visibility && !['public', 'private'].includes(visibility)) {
      res.status(400).json({ message: 'Invalid visibility' });
      return;
    }

    // 验证目标类型
    if (goalType && !['words', 'days', 'accuracy'].includes(goalType)) {
      res.status(400).json({ message: 'Invalid goal type' });
      return;
    }

    await StudyGroupModel.update(groupIdNum, userId, {
      name,
      description,
      goalType,
      goalTarget: goalTarget ? parseInt(goalTarget) : undefined,
      visibility,
      maxMembers: maxMembers ? parseInt(maxMembers) : undefined
    });

    res.json({
      message: 'Group updated successfully'
    });
  } catch (error) {
    console.error('Update group error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 解散小组
// =============================================
export const deleteGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    const result = await StudyGroupModel.deleteGroup(groupIdNum, userId);

    if (!result) {
      res.status(404).json({ message: 'Group not found or you are not the owner' });
      return;
    }

    res.json({
      message: 'Group deleted successfully'
    });
  } catch (error) {
    console.error('Delete group error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 通过邀请码加入小组
// =============================================
export const joinByInviteCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { inviteCode } = req.body;

    if (!inviteCode) {
      res.status(400).json({ message: 'Invite code is required' });
      return;
    }

    // 查找小组
    const group = await StudyGroupModel.findByInviteCode(inviteCode);
    if (!group) {
      res.status(404).json({ message: 'Invalid invite code' });
      return;
    }

    // 检查是否已加入
    const isMember = await StudyGroupModel.isMember(group.id, userId);
    if (isMember) {
      res.status(409).json({ message: 'Already a member of this group' });
      return;
    }

    // 检查是否已满员
    if (group.member_count >= group.max_members) {
      res.status(400).json({ message: 'Group is full' });
      return;
    }

    await StudyGroupModel.join(group.id, userId);

    res.status(201).json({
      message: 'Joined group successfully',
      group: {
        id: group.id,
        name: group.name
      }
    });
  } catch (error) {
    console.error('Join by invite code error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 直接申请加入小组
// =============================================
export const joinGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    // 检查小组是否存在
    const group = await StudyGroupModel.findById(groupIdNum);
    if (!group) {
      res.status(404).json({ message: 'Group not found' });
      return;
    }

    // 检查是否为公开小组
    if (group.visibility === 'private') {
      res.status(403).json({ message: 'This group is private. Please use invite code' });
      return;
    }

    // 检查是否已加入
    const isMember = await StudyGroupModel.isMember(groupIdNum, userId);
    if (isMember) {
      res.status(409).json({ message: 'Already a member of this group' });
      return;
    }

    // 检查是否已满员
    if (group.member_count >= group.max_members) {
      res.status(400).json({ message: 'Group is full' });
      return;
    }

    await StudyGroupModel.join(groupIdNum, userId);

    res.status(201).json({
      message: 'Joined group successfully'
    });
  } catch (error) {
    console.error('Join group error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 退出小组
// =============================================
export const leaveGroup = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    // 检查是否为成员
    const role = await StudyGroupModel.getMemberRole(groupIdNum, userId);
    if (!role) {
      res.status(404).json({ message: 'You are not a member of this group' });
      return;
    }

    // 群主不能退出，只能解散
    if (role === 'owner') {
      res.status(400).json({ message: 'Owner cannot leave the group. Please delete the group instead' });
      return;
    }

    await StudyGroupModel.leave(groupIdNum, userId);

    res.json({
      message: 'Left group successfully'
    });
  } catch (error) {
    console.error('Leave group error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取小组成员列表
// =============================================
export const getMembers = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    // 检查是否为成员
    const isMember = await StudyGroupModel.isMember(groupIdNum, userId);
    if (!isMember) {
      res.status(403).json({ message: 'You are not a member of this group' });
      return;
    }

    const members = await StudyGroupModel.getMembers(groupIdNum);

    res.json({
      members,
      total: members.length
    });
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 设置管理员
// =============================================
export const setAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;
    const { userId: targetUserId } = req.body;

    if (!targetUserId) {
      res.status(400).json({ message: 'Target user ID is required' });
      return;
    }

    const groupIdNum = parseInt(groupId);
    const targetUserIdNum = parseInt(targetUserId);

    if (isNaN(groupIdNum) || isNaN(targetUserIdNum)) {
      res.status(400).json({ message: 'Invalid ID' });
      return;
    }

    await StudyGroupModel.setAdmin(groupIdNum, targetUserIdNum, userId);

    res.json({
      message: 'Admin set successfully'
    });
  } catch (error: any) {
    console.error('Set admin error:', error);
    res.status(403).json({ message: error.message || 'Operation not allowed' });
  }
};

// =============================================
// 移除管理员
// =============================================
export const removeAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;
    const { userId: targetUserId } = req.body;

    if (!targetUserId) {
      res.status(400).json({ message: 'Target user ID is required' });
      return;
    }

    const groupIdNum = parseInt(groupId);
    const targetUserIdNum = parseInt(targetUserId);

    if (isNaN(groupIdNum) || isNaN(targetUserIdNum)) {
      res.status(400).json({ message: 'Invalid ID' });
      return;
    }

    await StudyGroupModel.removeAdmin(groupIdNum, targetUserIdNum, userId);

    res.json({
      message: 'Admin removed successfully'
    });
  } catch (error: any) {
    console.error('Remove admin error:', error);
    res.status(403).json({ message: error.message || 'Operation not allowed' });
  }
};

// =============================================
// 移除成员
// =============================================
export const removeMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;
    const { userId: targetUserId } = req.body;

    if (!targetUserId) {
      res.status(400).json({ message: 'Target user ID is required' });
      return;
    }

    const groupIdNum = parseInt(groupId);
    const targetUserIdNum = parseInt(targetUserId);

    if (isNaN(groupIdNum) || isNaN(targetUserIdNum)) {
      res.status(400).json({ message: 'Invalid ID' });
      return;
    }

    // 不能移除自己
    if (userId === targetUserIdNum) {
      res.status(400).json({ message: 'Cannot remove yourself. Use leave instead' });
      return;
    }

    await StudyGroupModel.removeMember(groupIdNum, targetUserIdNum, userId);

    res.json({
      message: 'Member removed successfully'
    });
  } catch (error: any) {
    console.error('Remove member error:', error);
    res.status(403).json({ message: error.message || 'Operation not allowed' });
  }
};

// =============================================
// 打卡
// =============================================
export const checkIn = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    // 检查是否为成员
    const isMember = await StudyGroupModel.isMember(groupIdNum, userId);
    if (!isMember) {
      res.status(403).json({ message: 'You are not a member of this group' });
      return;
    }

    // 获取当前打卡状态
    const memberStats = await StudyGroupModel.getMemberStats(groupIdNum, userId);

    await StudyGroupModel.checkIn(groupIdNum, userId);

    // 获取更新后的统计
    const updatedStats = await StudyGroupModel.getMemberStats(groupIdNum, userId);

    // 创建打卡动态
    await createCheckinActivity(userId, groupIdNum, updatedStats?.streak_days || 1);

    res.json({
      message: 'Check-in successful',
      streakDays: updatedStats?.streak_days || 1
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 更新贡献值
// =============================================
export const updateContribution = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;
    const { wordsLearned } = req.body;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    const wordsLearnedNum = parseInt(wordsLearned);
    if (isNaN(wordsLearnedNum) || wordsLearnedNum <= 0) {
      res.status(400).json({ message: 'Invalid words learned value' });
      return;
    }

    // 检查是否为成员
    const isMember = await StudyGroupModel.isMember(groupIdNum, userId);
    if (!isMember) {
      res.status(403).json({ message: 'You are not a member of this group' });
      return;
    }

    await StudyGroupModel.updateContribution(groupIdNum, userId, wordsLearnedNum);

    res.json({
      message: 'Contribution updated successfully'
    });
  } catch (error) {
    console.error('Update contribution error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 更新提醒设置
// =============================================
export const updateRemindSetting = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;
    const { optIn } = req.body;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    if (typeof optIn !== 'boolean') {
      res.status(400).json({ message: 'optIn must be a boolean' });
      return;
    }

    // 检查是否为成员
    const isMember = await StudyGroupModel.isMember(groupIdNum, userId);
    if (!isMember) {
      res.status(403).json({ message: 'You are not a member of this group' });
      return;
    }

    await StudyGroupModel.updateRemindOptIn(groupIdNum, userId, optIn);

    res.json({
      message: 'Remind setting updated successfully'
    });
  } catch (error) {
    console.error('Update remind setting error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取个人统计
// =============================================
export const getMyStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { groupId } = req.params;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    // 检查是否为成员
    const isMember = await StudyGroupModel.isMember(groupIdNum, userId);
    if (!isMember) {
      res.status(403).json({ message: 'You are not a member of this group' });
      return;
    }

    const stats = await StudyGroupModel.getMemberStats(groupIdNum, userId);

    res.json(stats);
  } catch (error) {
    console.error('Get my stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
