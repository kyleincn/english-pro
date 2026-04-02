import { Request, Response } from 'express';
import * as ActivityFeedModel from '../models/ActivityFeed';

// =============================================
// 获取用户的学习动态流
// =============================================
export const getActivityFeed = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { limit = '20', offset = '0' } = req.query;

    const activities = await ActivityFeedModel.findForUser(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      activities,
      total: activities.length
    });
  } catch (error) {
    console.error('Get activity feed error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取好友动态
// =============================================
export const getFriendsActivities = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { limit = '20' } = req.query;

    const activities = await ActivityFeedModel.findFriendsActivities(
      userId,
      parseInt(limit as string)
    );

    res.json({
      activities,
      total: activities.length
    });
  } catch (error) {
    console.error('Get friends activities error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取小组动态（支持可选认证）
// =============================================
export const getGroupActivities = async (req: Request, res: Response): Promise<void> => {
  try {
    // 可选认证：用户已登录则读取，未登录则忽略
    const userId = req.user?.userId;
    const { groupId } = req.params;
    const { limit = '20' } = req.query;

    const groupIdNum = parseInt(groupId);
    if (isNaN(groupIdNum)) {
      res.status(400).json({ message: 'Invalid group ID' });
      return;
    }

    const activities = await ActivityFeedModel.findGroupActivities(
      groupIdNum,
      parseInt(limit as string)
    );

    res.json({
      activities,
      total: activities.length
    });
  } catch (error) {
    console.error('Get group activities error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取用户的个人动态历史
// =============================================
export const getUserActivities = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { limit = '50' } = req.query;

    const userIdNum = parseInt(userId);
    if (isNaN(userIdNum)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    const activities = await ActivityFeedModel.findByUserId(
      userIdNum,
      parseInt(limit as string)
    );

    res.json({
      activities,
      total: activities.length
    });
  } catch (error) {
    console.error('Get user activities error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 删除动态
// =============================================
export const deleteActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { activityId } = req.params;

    const activityIdNum = parseInt(activityId);
    if (isNaN(activityIdNum)) {
      res.status(400).json({ message: 'Invalid activity ID' });
      return;
    }

    await ActivityFeedModel.remove(activityIdNum, userId);

    res.json({
      message: 'Activity deleted successfully'
    });
  } catch (error) {
    console.error('Delete activity error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取动态统计
// =============================================
export const getStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const count = await ActivityFeedModel.countByUserId(userId);

    res.json({
      totalActivities: count
    });
  } catch (error) {
    console.error('Get activity stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 创建学习动态（内部调用）
// =============================================
export const createStudyActivity = async (userId: number, wordsCount: number, xpEarned: number): Promise<void> => {
  await ActivityFeedModel.createStudyActivity(userId, wordsCount, xpEarned);
};

// =============================================
// 创建挑战动态（内部调用）
// =============================================
export const createChallengeActivityInternal = async (
  userId: number,
  challengeId: number,
  isWinner: boolean,
  xpEarned: number
): Promise<void> => {
  await ActivityFeedModel.createChallengeActivity(userId, challengeId, isWinner, xpEarned);
};

// =============================================
// 创建打卡动态（内部调用）
// =============================================
export const createCheckinActivityInternal = async (
  userId: number,
  groupId: number,
  streakDays: number
): Promise<void> => {
  await ActivityFeedModel.createCheckinActivity(userId, groupId, streakDays);
};

// =============================================
// 创建成就动态（内部调用）
// =============================================
export const createAchievementActivityInternal = async (
  userId: number,
  achievementId: string,
  achievementName: string
): Promise<void> => {
  await ActivityFeedModel.createAchievementActivity(userId, achievementId, achievementName);
};
