import { query, execute } from '../utils/db';

// =============================================
// 好友关系类型定义
// =============================================
export interface Friendship {
  id: number;
  user_id: number;
  friend_id: number;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: Date;
  updated_at: Date;
}

export interface FriendInvite {
  id: number;
  inviter_id: number;
  invite_code: string;
  expires_at: Date;
  used: boolean;
  used_by_id: number | null;
  created_at: Date;
}

// =============================================
// 查询：获取用户的好友列表
// =============================================
export const findAcceptedFriends = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT u.id, u.username, u.email, u.avatar_url, u.total_words, u.streak_days, u.last_study_date, f.created_at as friend_since
    FROM friendships f
    JOIN users u ON f.friend_id = u.id
    WHERE f.user_id = ? AND f.status = 'accepted'
    ORDER BY f.updated_at DESC
  `, [userId]);
};

// =============================================
// 查询：获取待处理的好友申请（发给当前用户的）
// =============================================
export const findPendingReceived = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT u.id, u.username, u.email, u.avatar_url, u.total_words, u.streak_days, f.id as friendship_id, f.created_at as applied_at
    FROM friendships f
    JOIN users u ON f.user_id = u.id
    WHERE f.friend_id = ? AND f.status = 'pending'
    ORDER BY f.created_at DESC
  `, [userId]);
};

// =============================================
// 查询：获取用户发起的好友申请（等待对方确认）
// =============================================
export const findPendingSent = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT u.id, u.username, u.email, u.avatar_url, u.total_words, u.streak_days, f.id as friendship_id, f.created_at as applied_at
    FROM friendships f
    JOIN users u ON f.friend_id = u.id
    WHERE f.user_id = ? AND f.status = 'pending'
    ORDER BY f.created_at DESC
  `, [userId]);
};

// =============================================
// 查询：根据用户名搜索用户（用于添加好友）
// =============================================
export const searchUsers = async (userId: number, keyword: string, limit: number = 20): Promise<any[]> => {
  return query(`
    SELECT id, username, email, avatar_url, total_words, streak_days
    FROM users
    WHERE id != ? AND username LIKE ?
    AND id NOT IN (
      SELECT friend_id FROM friendships WHERE user_id = ? AND status IN ('pending', 'accepted')
    )
    AND id NOT IN (
      SELECT user_id FROM friendships WHERE friend_id = ? AND status = 'blocked'
    )
    LIMIT ?
  `, [userId, `%${keyword}%`, userId, userId, limit]);
};

// =============================================
// 查询：检查是否存在好友关系
// =============================================
export const findFriendship = async (userId: number, friendId: number): Promise<Friendship | null> => {
  const results = await query<Friendship>(
    'SELECT * FROM friendships WHERE user_id = ? AND friend_id = ?',
    [userId, friendId]
  );
  return results.length > 0 ? results[0] : null;
};

// =============================================
// 查询：检查是否被对方拉黑
// =============================================
export const isBlockedBy = async (userId: number, potentialFriendId: number): Promise<boolean> => {
  const results = await query(
    'SELECT id FROM friendships WHERE user_id = ? AND friend_id = ? AND status = "blocked"',
    [potentialFriendId, userId]
  );
  return results.length > 0;
};

// =============================================
// 创建：发送好友申请
// =============================================
export const sendFriendRequest = async (userId: number, friendId: number): Promise<Friendship> => {
  const result = await execute(
    'INSERT INTO friendships (user_id, friend_id, status) VALUES (?, ?, "pending")',
    [userId, friendId]
  );
  const friendships = await query<Friendship>('SELECT * FROM friendships WHERE id = ?', [result.insertId]);
  return friendships[0];
};

// =============================================
// 更新：接受好友申请
// =============================================
export const acceptFriendRequest = async (friendshipId: number, userId: number): Promise<void> => {
  await execute(
    'UPDATE friendships SET status = "accepted", updated_at = NOW() WHERE id = ? AND friend_id = ? AND status = "pending"',
    [friendshipId, userId]
  );
};

// =============================================
// 更新：拒绝好友申请
// =============================================
export const rejectFriendRequest = async (friendshipId: number, userId: number): Promise<void> => {
  await execute(
    'DELETE FROM friendships WHERE id = ? AND friend_id = ? AND status = "pending"',
    [friendshipId, userId]
  );
};

// =============================================
// 更新：拉黑用户（同时删除好友关系）
// =============================================
export const blockUser = async (userId: number, blockedUserId: number): Promise<void> => {
  await execute(
    'UPDATE friendships SET status = "blocked", updated_at = NOW() WHERE user_id = ? AND friend_id = ?',
    [userId, blockedUserId]
  );
  // 删除反向的好友关系（如果存在）
  await execute(
    'DELETE FROM friendships WHERE user_id = ? AND friend_id = ?',
    [blockedUserId, userId]
  );
};

// =============================================
// 更新：解除拉黑
// =============================================
export const unblockUser = async (userId: number, blockedUserId: number): Promise<void> => {
  await execute(
    'DELETE FROM friendships WHERE user_id = ? AND friend_id = ? AND status = "blocked"',
    [userId, blockedUserId]
  );
};

// =============================================
// 删除：删除好友关系（双方都删除）
// =============================================
export const removeFriend = async (userId: number, friendId: number): Promise<void> => {
  await execute(
    'DELETE FROM friendships WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)',
    [userId, friendId, friendId, userId]
  );
};

// =============================================
// 统计：获取好友数量
// =============================================
export const countFriends = async (userId: number): Promise<number> => {
  const results = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM friendships WHERE user_id = ? AND status = "accepted"',
    [userId]
  );
  return results[0]?.count || 0;
};

// =============================================
// 统计：获取待处理申请数量
// =============================================
export const countPendingReceived = async (userId: number): Promise<number> => {
  const results = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM friendships WHERE friend_id = ? AND status = "pending"',
    [userId]
  );
  return results[0]?.count || 0;
};

// =============================================
// 邀请码操作
// =============================================
export const createInviteCode = async (inviterId: number, expiresInHours: number = 24): Promise<FriendInvite> => {
  const inviteCode = `INV-${generateRandomCode(8)}`;
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

  const result = await execute(
    'INSERT INTO friend_invites (inviter_id, invite_code, expires_at) VALUES (?, ?, ?)',
    [inviterId, inviteCode, expiresAt]
  );

  const invites = await query<FriendInvite>('SELECT * FROM friend_invites WHERE id = ?', [result.insertId]);
  return invites[0];
};

export const findInviteByCode = async (inviteCode: string): Promise<FriendInvite | null> => {
  const results = await query<FriendInvite>(
    'SELECT * FROM friend_invites WHERE invite_code = ?',
    [inviteCode]
  );
  return results.length > 0 ? results[0] : null;
};

export const useInviteCode = async (inviteId: number, userId: number): Promise<void> => {
  await execute(
    'UPDATE friend_invites SET used = TRUE, used_by_id = ? WHERE id = ?',
    [userId, inviteId]
  );
};

export const getMyInviteCodes = async (userId: number): Promise<FriendInvite[]> => {
  return query(
    'SELECT * FROM friend_invites WHERE inviter_id = ? AND used = FALSE AND expires_at > NOW() ORDER BY created_at DESC',
    [userId]
  );
};

// 辅助函数：生成随机邀请码
const generateRandomCode = (length: number): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};
