import { Request, Response } from 'express';
import * as UserModel from '../models/User';
import * as LearningRecordModel from '../models/LearningRecord';
import { statsCache } from '../utils/redis';

// 更新用户信息
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { username, avatar_url } = req.body;

    const updateData: { username?: string; avatar_url?: string } = {};
    if (username !== undefined) updateData.username = username;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

    const user = await UserModel.update(userId, updateData);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // 清除缓存
    await statsCache.clearUserStats(userId);

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar_url: user.avatar_url
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取用户学习统计
export const getStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // 尝试从缓存获取
    const cachedStats = await statsCache.getUserStats(userId);
    if (cachedStats) {
      res.json(cachedStats);
      return;
    }

    // 获取用户基本信息
    const user = await UserModel.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // 获取学习统计
    const wordStats = await LearningRecordModel.getUserStats(userId);

    // 获取今日学习数量
    const todayRecords = await LearningRecordModel.getTodayRecords(userId);

    const stats = {
      user: {
        id: user.id,
        username: user.username,
        avatar_url: user.avatar_url,
        streak_days: user.streak_days,
        total_words: user.total_words
      },
      words: wordStats,
      today: {
        studied: todayRecords.length,
        reviewed: todayRecords.filter(r => r.review_count > 0).length
      }
    };

    // 缓存统计信息（5分钟）
    await statsCache.setUserStats(userId, stats, 300);

    res.json(stats);
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取学习日历
export const getCalendar = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { year, month } = req.query;
    const y = parseInt(year as string) || new Date().getFullYear();
    const m = parseInt(month as string) || new Date().getMonth() + 1;

    const calendar = await LearningRecordModel.getStudyCalendar(userId, y, m);

    res.json({
      year: y,
      month: m,
      data: calendar
    });
  } catch (error) {
    console.error('Get calendar error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
