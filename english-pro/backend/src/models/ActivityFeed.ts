import { query, execute } from '../utils/db';

// =============================================
// 学习动态类型定义
// =============================================
export interface ActivityFeed {
  id: number;
  user_id: number;
  activity_type: 'study' | 'challenge' | 'achievement' | 'checkin' | 'group';
  content: any;
  target_id: number | null;
  target_type: string | null;
  visibility: 'public' | 'friends' | 'group' | 'private';
  group_id: number | null;
  xp_earned: number;
  created_at: Date;
}

// =============================================
// 创建：发布学习动态
// =============================================
export const create = async (input: {
  userId: number;
  activityType: 'study' | 'challenge' | 'achievement' | 'checkin' | 'group';
  content?: any;
  targetId?: number;
  targetType?: string;
  visibility?: 'public' | 'friends' | 'group' | 'private';
  groupId?: number;
  xpEarned?: number;
}): Promise<ActivityFeed> => {
  const result = await execute(`
    INSERT INTO activity_feed
    (user_id, activity_type, content, target_id, target_type, visibility, group_id, xp_earned)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    input.userId,
    input.activityType,
    input.content ? JSON.stringify(input.content) : null,
    input.targetId || null,
    input.targetType || null,
    input.visibility || 'friends',
    input.groupId || null,
    input.xpEarned || 0
  ]);

  const feeds = await query<ActivityFeed>('SELECT * FROM activity_feed WHERE id = ?', [result.insertId]);
  return feeds[0];
};

// =============================================
// 查询：获取用户的学习动态流（首页）
// =============================================
export const findForUser = async (userId: number, limit: number = 20, offset: number = 0): Promise<any[]> => {
  // 获取用户的好友列表
  const friends = await query<{ friend_id: number }>(
    'SELECT friend_id FROM friendships WHERE user_id = ? AND status = "accepted"',
    [userId]
  );
  const friendIds = friends.map(f => f.friend_id);

  // 获取用户加入的小组
  const groups = await query<{ group_id: number }>(
    'SELECT group_id FROM group_members WHERE user_id = ?',
    [userId]
  );
  const groupIds = groups.map(g => g.group_id);

  // 构建动态查询
  // 可见性规则：
  // - public: 所有人都可见
  // - friends: 仅好友可见
  // - group: 仅同组成员可见
  // - private: 仅自己可见

  const conditions: string[] = [];
  const params: any[] = [];

  // 自己发布的动态
  conditions.push('af.user_id = ?');
  params.push(userId);

  if (friendIds.length > 0) {
    // 好友的动态（friends 或 public）
    conditions.push(`(af.user_id IN (${friendIds.join(',')}) AND af.visibility IN ('friends', 'public'))`);
  }

  if (groupIds.length > 0) {
    // 小组成员的动态（group 或 public）
    conditions.push(`(af.group_id IN (${groupIds.join(',')}) AND af.visibility IN ('group', 'public'))`);
  }

  // 公开动态
  conditions.push("af.visibility = 'public'");

  const sql = `
    SELECT af.*, u.username, u.avatar_url,
           CASE
             WHEN af.activity_type = 'study' THEN CONCAT(u.username, ' 完成了学习')
             WHEN af.activity_type = 'challenge' THEN CONCAT(u.username, ' 发起了学习挑战')
             WHEN af.activity_type = 'achievement' THEN CONCAT(u.username, ' 获得了成就')
             WHEN af.activity_type = 'checkin' THEN CONCAT(u.username, ' 完成了打卡')
             WHEN af.activity_type = 'group' THEN CONCAT(u.username, ' 在小组中活跃')
             ELSE u.username
           END as activity_text
    FROM activity_feed af
    JOIN users u ON af.user_id = u.id
    WHERE (${conditions.join(' OR ')})
    ORDER BY af.created_at DESC
    LIMIT ? OFFSET ?
  `;

  return query(sql, [...params, limit, offset]);
};

// =============================================
// 查询：获取好友动态
// =============================================
export const findFriendsActivities = async (userId: number, limit: number = 20): Promise<any[]> => {
  const friends = await query<{ friend_id: number }>(
    'SELECT friend_id FROM friendships WHERE user_id = ? AND status = "accepted"',
    [userId]
  );
  const friendIds = friends.map(f => f.friend_id);

  if (friendIds.length === 0) {
    return [];
  }

  return query(`
    SELECT af.*, u.username, u.avatar_url
    FROM activity_feed af
    JOIN users u ON af.user_id = u.id
    WHERE af.user_id IN (${friendIds.join(',')})
    AND af.visibility IN ('friends', 'public')
    ORDER BY af.created_at DESC
    LIMIT ?
  `, [limit]);
};

// =============================================
// 查询：获取小组动态
// =============================================
export const findGroupActivities = async (groupId: number, limit: number = 20): Promise<any[]> => {
  return query(`
    SELECT af.*, u.username, u.avatar_url
    FROM activity_feed af
    JOIN users u ON af.user_id = u.id
    WHERE af.group_id = ?
    ORDER BY af.created_at DESC
    LIMIT ?
  `, [groupId, limit]);
};

// =============================================
// 查询：获取用户的个人动态历史
// =============================================
export const findByUserId = async (userId: number, limit: number = 50): Promise<any[]> => {
  return query(`
    SELECT af.*, u.username, u.avatar_url
    FROM activity_feed af
    JOIN users u ON af.user_id = u.id
    WHERE af.user_id = ?
    ORDER BY af.created_at DESC
    LIMIT ?
  `, [userId, limit]);
};

// =============================================
// 删除：删除动态
// =============================================
export const remove = async (feedId: number, userId: number): Promise<void> => {
  await execute(
    'DELETE FROM activity_feed WHERE id = ? AND user_id = ?',
    [feedId, userId]
  );
};

// =============================================
// 统计：获取用户动态数量
// =============================================
export const countByUserId = async (userId: number): Promise<number> => {
  const results = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM activity_feed WHERE user_id = ?',
    [userId]
  );
  return results[0]?.count || 0;
};

// =============================================
// 辅助函数：创建学习动态
// =============================================
export const createStudyActivity = async (userId: number, wordsCount: number, xpEarned: number): Promise<void> => {
  await create({
    userId,
    activityType: 'study',
    content: { words_count: wordsCount },
    visibility: 'friends',
    xpEarned
  });
};

// =============================================
// 辅助函数：创建挑战动态
// =============================================
export const createChallengeActivity = async (
  userId: number,
  challengeId: number,
  isWinner: boolean,
  xpEarned: number
): Promise<void> => {
  await create({
    userId,
    activityType: 'challenge',
    content: { challenge_id: challengeId, won: isWinner },
    targetId: challengeId,
    targetType: 'challenge',
    visibility: 'friends',
    xpEarned
  });
};

// =============================================
// 辅助函数：创建打卡动态
// =============================================
export const createCheckinActivity = async (userId: number, groupId: number, streakDays: number): Promise<void> => {
  await create({
    userId,
    activityType: 'checkin',
    content: { streak_days: streakDays },
    targetId: groupId,
    targetType: 'group',
    groupId,
    visibility: 'group'
  });
};

// =============================================
// 辅助函数：创建成就动态
// =============================================
export const createAchievementActivity = async (
  userId: number,
  achievementId: string,
  achievementName: string
): Promise<void> => {
  await create({
    userId,
    activityType: 'achievement',
    content: { achievement_id: achievementId, name: achievementName },
    targetId: parseInt(achievementId),
    targetType: 'achievement',
    visibility: 'friends',
    xpEarned: 0
  });
};
