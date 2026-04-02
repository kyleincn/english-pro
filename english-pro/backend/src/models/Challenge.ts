import { query, execute } from '../utils/db';

// =============================================
// 学习挑战类型定义
// =============================================
export interface Challenge {
  id: number;
  challenger_id: number;
  challenged_id: number;
  challenge_type: 'friend' | 'class';
  period_type: 'daily' | 'weekly';
  goal: number;
  score_rule: 'words_count' | 'days' | 'accuracy';
  reward_xp: number;
  winner_id: number | null;
  loser_id: number | null;
  status: 'pending' | 'active' | 'completed' | 'cancelled' | 'declined' | 'expired';
  start_date: Date | null;
  end_date: Date | null;
  challenger_progress: number;
  challenged_progress: number;
  created_at: Date;
  updated_at: Date;
}

// =============================================
// 查询：获取用户参与的所有挑战
// =============================================
export const findByUserId = async (userId: number, status?: string): Promise<any[]> => {
  let sql = `
    SELECT c.*,
           cu.username as challenger_username, cu.avatar_url as challenger_avatar,
           pu.username as challenged_username, pu.avatar_url as challenged_avatar
    FROM challenges c
    JOIN users cu ON c.challenger_id = cu.id
    JOIN users pu ON c.challenged_id = pu.id
    WHERE (c.challenger_id = ? OR c.challenged_id = ?)
  `;
  const params: any[] = [userId, userId];

  if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }

  sql += ' ORDER BY c.created_at DESC';

  return query(sql, params);
};

// =============================================
// 查询：获取待处理的挑战（需要用户操作）
// =============================================
export const findPendingForUser = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT c.*,
           cu.username as challenger_username, cu.avatar_url as challenger_avatar
    FROM challenges c
    JOIN users cu ON c.challenger_id = cu.id
    WHERE c.challenged_id = ? AND c.status = 'pending'
    ORDER BY c.created_at DESC
  `, [userId]);
};

// =============================================
// 查询：获取进行中的挑战
// =============================================
export const findActiveForUser = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT c.*,
           cu.username as challenger_username, cu.avatar_url as challenger_avatar,
           pu.username as challenged_username, pu.avatar_url as challenged_avatar
    FROM challenges c
    JOIN users cu ON c.challenger_id = cu.id
    JOIN users pu ON c.challenged_id = pu.id
    WHERE (c.challenger_id = ? OR c.challenged_id = ?) AND c.status = 'active'
    ORDER BY c.end_date ASC
  `, [userId]);
};

// =============================================
// 查询：根据ID获取挑战详情
// =============================================
export const findById = async (challengeId: number): Promise<any | null> => {
  const results = await query(`
    SELECT c.*,
           cu.username as challenger_username, cu.avatar_url as challenger_avatar,
           pu.username as challenged_username, pu.avatar_url as challenged_avatar,
           wu.username as winner_username,
           lu.username as loser_username
    FROM challenges c
    JOIN users cu ON c.challenger_id = cu.id
    JOIN users pu ON c.challenged_id = pu.id
    LEFT JOIN users wu ON c.winner_id = wu.id
    LEFT JOIN users lu ON c.loser_id = lu.id
    WHERE c.id = ?
  `, [challengeId]);
  return results.length > 0 ? results[0] : null;
};

// =============================================
// 创建：发起挑战
// =============================================
export const create = async (input: {
  challengerId: number;
  challengedId: number;
  challengeType: 'friend' | 'class';
  periodType: 'daily' | 'weekly';
  goal: number;
  scoreRule: 'words_count' | 'days' | 'accuracy';
  rewardXp?: number;
}): Promise<Challenge> => {
  const rewardXp = input.rewardXp || 100;

  const result = await execute(`
    INSERT INTO challenges
    (challenger_id, challenged_id, challenge_type, period_type, goal, score_rule, reward_xp, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `, [input.challengerId, input.challengedId, input.challengeType, input.periodType, input.goal, input.scoreRule, rewardXp]);

  const challenges = await query<Challenge>('SELECT * FROM challenges WHERE id = ?', [result.insertId]);
  return challenges[0];
};

// =============================================
// 更新：接受挑战
// =============================================
export const accept = async (challengeId: number, userId: number): Promise<void> => {
  // 计算开始和结束日期
  const now = new Date();
  const periodType = await query<{ period_type: string }>(
    'SELECT period_type FROM challenges WHERE id = ?',
    [challengeId]
  );

  let endDate: Date;
  if (periodType[0]?.period_type === 'weekly') {
    // 周挑战：7天后
    endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  } else {
    // 日挑战：明天
    endDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    endDate.setHours(23, 59, 59, 999);
  }

  await execute(`
    UPDATE challenges
    SET status = 'active', start_date = ?, end_date = ?, updated_at = NOW()
    WHERE id = ? AND challenged_id = ? AND status = 'pending'
  `, [now, endDate, challengeId, userId]);
};

// =============================================
// 更新：拒绝挑战
// =============================================
export const decline = async (challengeId: number, userId: number): Promise<void> => {
  await execute(
    'UPDATE challenges SET status = "declined", updated_at = NOW() WHERE id = ? AND challenged_id = ? AND status = "pending"',
    [challengeId, userId]
  );
};

// =============================================
// 更新：取消挑战（发起者）
// =============================================
export const cancel = async (challengeId: number, userId: number): Promise<void> => {
  await execute(
    'UPDATE challenges SET status = "cancelled", updated_at = NOW() WHERE id = ? AND challenger_id = ? AND status = "pending"',
    [challengeId, userId]
  );
};

// =============================================
// 更新：挑战进度
// =============================================
export const updateProgress = async (
  challengeId: number,
  userId: number,
  progress: number
): Promise<void> => {
  // 判断用户是挑战者还是被挑战者
  const challenge = await findById(challengeId);
  if (!challenge) return;

  if (challenge.challenger_id === userId) {
    await execute(
      'UPDATE challenges SET challenger_progress = ?, updated_at = NOW() WHERE id = ?',
      [progress, challengeId]
    );
  } else if (challenge.challenged_id === userId) {
    await execute(
      'UPDATE challenges SET challenged_progress = ?, updated_at = NOW() WHERE id = ?',
      [progress, challengeId]
    );
  }
};

// =============================================
// 更新：结算挑战
// =============================================
export const settle = async (challengeId: number): Promise<{ winnerId: number | null; loserId: number | null; rewardXp: number }> => {
  const challenge = await findById(challengeId);
  if (!challenge) {
    return { winnerId: null, loserId: null, rewardXp: 0 };
  }

  // 比较进度
  let winnerId: number | null = null;
  let loserId: number | null = null;

  if (challenge.challenger_progress > challenge.challenged_progress) {
    winnerId = challenge.challenger_id;
    loserId = challenge.challenged_id;
  } else if (challenge.challenged_progress > challenge.challenger_progress) {
    winnerId = challenge.challenged_id;
    loserId = challenge.challenger_id;
  }
  // 平局：双方都为空

  await execute(`
    UPDATE challenges
    SET status = 'completed', winner_id = ?, loser_id = ?, updated_at = NOW()
    WHERE id = ?
  `, [winnerId, loserId, challengeId]);

  // 更新连胜记录
  if (winnerId) {
    await updateStreak(winnerId, true);
  }
  if (loserId) {
    await updateStreak(loserId, false);
  }

  return { winnerId, loserId, rewardXp: challenge.reward_xp };
};

// =============================================
// 批量：结算过期的挑战
// =============================================
export const settleExpiredChallenges = async (): Promise<number> => {
  // 获取所有过期的进行中挑战
  const expiredChallenges = await query<Challenge>(`
    SELECT id FROM challenges
    WHERE status = 'active' AND end_date < NOW()
  `, []);

  for (const challenge of expiredChallenges) {
    await settle(challenge.id);
  }

  return expiredChallenges.length;
};

// =============================================
// 更新：设置过期状态
// =============================================
export const expire = async (challengeId: number): Promise<void> => {
  await execute(
    'UPDATE challenges SET status = "expired", updated_at = NOW() WHERE id = ? AND status = "pending"',
    [challengeId]
  );
};

// =============================================
// 连胜记录操作
// =============================================
export const updateStreak = async (userId: number, won: boolean): Promise<void> => {
  if (won) {
    // 增加连胜
    await execute(`
      INSERT INTO challenge_streaks (user_id, current_streak, max_streak, last_win_date)
      VALUES (?, 1, 1, CURDATE())
      ON DUPLICATE KEY UPDATE
        current_streak = current_streak + 1,
        max_streak = GREATEST(max_streak, current_streak + 1),
        last_win_date = CURDATE(),
        updated_at = NOW()
    `, [userId]);
  } else {
    // 重置连胜
    await execute(`
      INSERT INTO challenge_streaks (user_id, current_streak, max_streak)
      VALUES (?, 0, max_streak)
      ON DUPLICATE KEY UPDATE
        current_streak = 0,
        updated_at = NOW()
    `, [userId]);
  }
};

export const getStreak = async (userId: number): Promise<{ current: number; max: number }> => {
  const results = await query<{ current_streak: number; max_streak: number }>(
    'SELECT current_streak, max_streak FROM challenge_streaks WHERE user_id = ?',
    [userId]
  );
  return {
    current: results[0]?.current_streak || 0,
    max: results[0]?.max_streak || 0
  };
};

// =============================================
// 统计：获取用户挑战统计数据
// =============================================
export const getStats = async (userId: number): Promise<any> => {
  const results = await query(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN winner_id = ? THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN loser_id = ? THEN 1 ELSE 0 END) as losses,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active
    FROM challenges
    WHERE (challenger_id = ? OR challenged_id = ?) AND status IN ('completed', 'active')
  `, [userId, userId, userId, userId]);

  const streak = await getStreak(userId);

  return {
    total: results[0]?.total || 0,
    wins: results[0]?.wins || 0,
    losses: results[0]?.losses || 0,
    active: results[0]?.active || 0,
    currentStreak: streak.current,
    maxStreak: streak.max
  };
};

// =============================================
// 查询：检查用户是否为好友关系
// =============================================
export const areFriends = async (userId1: number, userId2: number): Promise<boolean> => {
  const results = await query(
    'SELECT id FROM friendships WHERE user_id = ? AND friend_id = ? AND status = "accepted"',
    [userId1, userId2]
  );
  return results.length > 0;
};
