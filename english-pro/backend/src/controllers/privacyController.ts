import { Request, Response } from 'express';
import * as PrivacyModel from '../models/UserPrivacySettings';

// =============================================
// 获取隐私设置
// =============================================
export const getPrivacySettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    let settings = await PrivacyModel.findByUserId(userId);

    // 如果没有设置，创建默认设置
    if (!settings) {
      settings = await PrivacyModel.upsert(userId, {});
    }

    res.json(settings);
  } catch (error) {
    console.error('Get privacy settings error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 更新隐私设置
// =============================================
export const updatePrivacySettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const {
      profileVisibility,
      activityVisibility,
      learningStatsVisibility,
      allowFriendRequests,
      allowGroupInvites
    } = req.body;

    // 验证可见性设置
    if (profileVisibility && !['public', 'friends', 'private'].includes(profileVisibility)) {
      res.status(400).json({ message: 'Invalid profile visibility' });
      return;
    }

    if (activityVisibility && !['public', 'friends', 'group', 'private'].includes(activityVisibility)) {
      res.status(400).json({ message: 'Invalid activity visibility' });
      return;
    }

    if (learningStatsVisibility && !['public', 'friends', 'private'].includes(learningStatsVisibility)) {
      res.status(400).json({ message: 'Invalid learning stats visibility' });
      return;
    }

    const settings = await PrivacyModel.upsert(userId, {
      profileVisibility,
      activityVisibility,
      learningStatsVisibility,
      allowFriendRequests,
      allowGroupInvites
    });

    res.json({
      message: 'Privacy settings updated successfully',
      settings
    });
  } catch (error) {
    console.error('Update privacy settings error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 重置隐私设置为默认值
// =============================================
export const resetPrivacySettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    await PrivacyModel.resetToDefault(userId);

    res.json({
      message: 'Privacy settings reset to default'
    });
  } catch (error) {
    console.error('Reset privacy settings error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 检查是否允许接收好友请求（内部调用）
// =============================================
export const canReceiveFriendRequests = async (userId: number): Promise<boolean> => {
  return PrivacyModel.canReceiveFriendRequests(userId);
};

// =============================================
// 检查是否允许接收小组邀请（内部调用）
// =============================================
export const canReceiveGroupInvites = async (userId: number): Promise<boolean> => {
  return PrivacyModel.canReceiveGroupInvites(userId);
};

// =============================================
// 检查是否可以查看用户资料（内部调用）
// =============================================
export const canViewProfile = async (
  profileOwnerId: number,
  viewerId: number | null
): Promise<boolean> => {
  return PrivacyModel.canViewProfile(profileOwnerId, viewerId);
};

// =============================================
// 检查是否可以查看动态（内部调用）
// =============================================
export const canViewActivity = async (
  activityOwnerId: number,
  activityVisibility: string,
  activityGroupId: number | null,
  viewerId: number | null
): Promise<boolean> => {
  return PrivacyModel.canViewActivity(activityOwnerId, activityVisibility, activityGroupId, viewerId);
};
