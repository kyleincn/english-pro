import { Request, Response } from 'express';
import { query } from '../utils/db';

// 排行榜条目类型
export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  username: string;
  avatar_url?: string;
  total_words: number;
  streak_days: number;
  total_xp: number;
}

// 排行榜查询类型
type LeaderboardType = 'words' | 'streak' | 'xp';

// 允许的排序字段（白名单，防止 SQL 注入）
const VALID_ORDER_FIELDS = ['total_words', 'streak_days', 'total_xp', 'username'];

// 获取排序字段（带白名单验证）
function getValidatedOrderBy(type: LeaderboardType): string {
  const orderMap: Record<LeaderboardType, string> = {
    words: 'total_words',
    streak: 'streak_days',
    xp: 'total_xp',
  };
  const orderBy = orderMap[type] || 'total_xp';
  return VALID_ORDER_FIELDS.includes(orderBy) ? orderBy : 'total_xp';
}

// 获取排行榜
export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // 解析查询参数
    const type = (req.query.type as LeaderboardType) || 'xp';
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));

    // 确定排序字段（白名单验证）
    const orderBy = getValidatedOrderBy(type);

    // 计算偏移量
    const offset = (page - 1) * limit;

    // 获取排行榜数据
    const entries = await query<LeaderboardEntry>(
      `SELECT 
        u.id as user_id,
        u.username,
        u.avatar_url,
        COALESCE(lr.total_words, 0) as total_words,
        u.streak_days,
        COALESCE(xp.total_xp, 0) as total_xp
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) as total_words
        FROM learning_records
        GROUP BY user_id
      ) lr ON u.id = lr.user_id
      LEFT JOIN (
        SELECT user_id, 
          SUM(CASE 
            WHEN review_count = 1 THEN 2  -- 学习新单词
            WHEN review_count > 1 THEN 1  -- 复习
            ELSE 0
          END) as total_xp
        FROM learning_records
        GROUP BY user_id
      ) xp ON u.id = xp.user_id
      ORDER BY ${orderBy} DESC, u.username ASC
      LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    // 获取总数
    const countResult = await query<{ count: number }>(
      'SELECT COUNT(*) as count FROM users'
    );
    const total = countResult[0]?.count || 0;

    // 添加排名
    const rankedEntries = entries.map((entry, index) => ({
      ...entry,
      rank: offset + index + 1
    }));

    res.json({
      type,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      entries: rankedEntries
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取当前用户排名
export const getMyRank = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // 解析查询参数
    const type = (req.query.type as LeaderboardType) || 'xp';

    // 确定排序字段（白名单验证）
    const orderBy = getValidatedOrderBy(type);

    // 获取当前用户的统计数据
    const userStats = await query<{ total_words: number; total_xp: number; streak_days: number }>(
      `SELECT 
        u.streak_days,
        COALESCE(lr.total_words, 0) as total_words,
        COALESCE(xp.total_xp, 0) as total_xp
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) as total_words
        FROM learning_records
        WHERE user_id = ?
        GROUP BY user_id
      ) lr ON u.id = lr.user_id
      LEFT JOIN (
        SELECT user_id, 
          SUM(CASE 
            WHEN review_count = 1 THEN 2
            WHEN review_count > 1 THEN 1
            ELSE 0
          END) as total_xp
        FROM learning_records
        WHERE user_id = ?
        GROUP BY user_id
      ) xp ON u.id = xp.user_id
      WHERE u.id = ?`,
      [userId, userId, userId]
    );

    if (userStats.length === 0) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const stats = userStats[0];

    // 获取用户的XP值用于排名计算
    let myValue: number;
    switch (type) {
      case 'words':
        myValue = stats.total_words;
        break;
      case 'streak':
        myValue = stats.streak_days;
        break;
      case 'xp':
      default:
        myValue = stats.total_xp;
        break;
    }

    // 计算排名：比当前用户 XP 高的用户数量 + 1
    const rankResult = await query<{ rank: number }>(
      `SELECT COUNT(*) + 1 as rank FROM (
        SELECT u.id,
          COALESCE(lr.total_words, 0) as total_words,
          COALESCE(xp.total_xp, 0) as total_xp,
          u.streak_days
        FROM users u
        LEFT JOIN (
          SELECT user_id, COUNT(*) as total_words
          FROM learning_records
          GROUP BY user_id
        ) lr ON u.id = lr.user_id
        LEFT JOIN (
          SELECT user_id, 
            SUM(CASE 
              WHEN review_count = 1 THEN 2
              WHEN review_count > 1 THEN 1
              ELSE 0
            END) as total_xp
          FROM learning_records
          GROUP BY user_id
        ) xp ON u.id = xp.user_id
      ) ranked
      WHERE ${orderBy} > ?`,
      [myValue]
    );

    const rank = rankResult[0]?.rank || 1;

    res.json({
      type,
      rank,
      stats: {
        total_words: stats.total_words,
        streak_days: stats.streak_days,
        total_xp: stats.total_xp
      }
    });
  } catch (error) {
    console.error('Get my rank error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
