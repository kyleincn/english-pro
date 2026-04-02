import { query, execute } from '../utils/db';

// =============================================
// 用户隐私设置类型定义
// =============================================
export interface UserPrivacySettings {
  id: number;
  user_id: number;
  profile_visibility: 'public' | 'friends' | 'private';
  activity_visibility: 'public' | 'friends' | 'group' | 'private';
  learning_stats_visibility: 'public' | 'friends' | 'private';
  allow_friend_requests: boolean;
  allow_group_invites: boolean;
  updated_at: Date;
}

// =============================================
// 查询：获取用户隐私设置
// =============================================
export const findByUserId = async (userId: number): Promise<UserPrivacySettings | null> => {
  const results = await query<UserPrivacySettings>(
    'SELECT * FROM user_privacy_settings WHERE user_id = ?',
    [userId]
  );
  return results.length > 0 ? results[0] : null;
};

// =============================================
// 创建或更新：设置用户隐私设置
// =============================================
export const upsert = async (userId: number, input: {
  profileVisibility?: 'public' | 'friends' | 'private';
  activityVisibility?: 'public' | 'friends' | 'group' | 'private';
  learningStatsVisibility?: 'public' | 'friends' | 'private';
  allowFriendRequests?: boolean;
  allowGroupInvites?: boolean;
}): Promise<UserPrivacySettings> => {
  // 先尝试更新
  const existing = await findByUserId(userId);

  if (existing) {
    const fields: string[] = [];
    const values: any[] = [];

    if (input.profileVisibility !== undefined) {
      fields.push('profile_visibility = ?');
      values.push(input.profileVisibility);
    }
    if (input.activityVisibility !== undefined) {
      fields.push('activity_visibility = ?');
      values.push(input.activityVisibility);
    }
    if (input.learningStatsVisibility !== undefined) {
      fields.push('learning_stats_visibility = ?');
      values.push(input.learningStatsVisibility);
    }
    if (input.allowFriendRequests !== undefined) {
      fields.push('allow_friend_requests = ?');
      values.push(input.allowFriendRequests);
    }
    if (input.allowGroupInvites !== undefined) {
      fields.push('allow_group_invites = ?');
      values.push(input.allowGroupInvites);
    }

    if (fields.length > 0) {
      values.push(userId);
      await execute(
        `UPDATE user_privacy_settings SET ${fields.join(', ')}, updated_at = NOW() WHERE user_id = ?`,
        values
      );
    }
  } else {
    // 创建默认设置
    await execute(`
      INSERT INTO user_privacy_settings
      (user_id, profile_visibility, activity_visibility, learning_stats_visibility, allow_friend_requests, allow_group_invites)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      userId,
      input.profileVisibility || 'friends',
      input.activityVisibility || 'friends',
      input.learningStatsVisibility || 'friends',
      input.allowFriendRequests !== undefined ? input.allowFriendRequests : true,
      input.allowGroupInvites !== undefined ? input.allowGroupInvites : true
    ]);
  }

  return (await findByUserId(userId))!;
};

// =============================================
// 获取：检查是否允许接收好友请求
// =============================================
export const canReceiveFriendRequests = async (userId: number): Promise<boolean> => {
  const settings = await findByUserId(userId);
  return settings?.allow_friend_requests ?? true;
};

// =============================================
// 获取：检查是否允许接收小组邀请
// =============================================
export const canReceiveGroupInvites = async (userId: number): Promise<boolean> => {
  const settings = await findByUserId(userId);
  return settings?.allow_group_invites ?? true;
};

// =============================================
// 获取：获取用户资料可见性设置
// =============================================
export const getProfileVisibility = async (userId: number): Promise<string> => {
  const settings = await findByUserId(userId);
  return settings?.profile_visibility || 'friends';
};

// =============================================
// 获取：获取动态可见性设置
// =============================================
export const getActivityVisibility = async (userId: number): Promise<string> => {
  const settings = await findByUserId(userId);
  return settings?.activity_visibility || 'friends';
};

// =============================================
// 辅助：检查查看者是否有权限查看用户资料
// =============================================
export const canViewProfile = async (
  profileOwnerId: number,
  viewerId: number | null
): Promise<boolean> => {
  // 未登录用户
  if (!viewerId) {
    const visibility = await getProfileVisibility(profileOwnerId);
    return visibility === 'public';
  }

  // 查看自己
  if (viewerId === profileOwnerId) {
    return true;
  }

  const visibility = await getProfileVisibility(profileOwnerId);

  if (visibility === 'public') {
    return true;
  }

  if (visibility === 'private') {
    return false;
  }

  // friends: 检查是否为好友
  if (visibility === 'friends') {
    const results = await query(
      'SELECT id FROM friendships WHERE user_id = ? AND friend_id = ? AND status = "accepted"',
      [profileOwnerId, viewerId]
    );
    return results.length > 0;
  }

  return false;
};

// =============================================
// 辅助：检查查看者是否有权限查看用户动态
// =============================================
export const canViewActivity = async (
  activityOwnerId: number,
  activityVisibility: string,
  activityGroupId: number | null,
  viewerId: number | null
): Promise<boolean> => {
  // 未登录用户
  if (!viewerId) {
    return activityVisibility === 'public';
  }

  // 查看自己
  if (viewerId === activityOwnerId) {
    return true;
  }

  if (activityVisibility === 'public') {
    return true;
  }

  if (activityVisibility === 'private') {
    return false;
  }

  if (activityVisibility === 'friends') {
    // 检查是否为好友
    const results = await query(
      'SELECT id FROM friendships WHERE user_id = ? AND friend_id = ? AND status = "accepted"',
      [activityOwnerId, viewerId]
    );
    return results.length > 0;
  }

  if (activityVisibility === 'group' && activityGroupId) {
    // 检查是否为同组成员
    const results = await query(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
      [activityGroupId, viewerId]
    );
    return results.length > 0;
  }

  return false;
};

// =============================================
// 重置设置为默认值
// =============================================
export const resetToDefault = async (userId: number): Promise<void> => {
  await upsert(userId, {
    profileVisibility: 'friends',
    activityVisibility: 'friends',
    learningStatsVisibility: 'friends',
    allowFriendRequests: true,
    allowGroupInvites: true
  });
};
