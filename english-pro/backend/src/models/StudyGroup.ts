import { query, execute } from '../utils/db';

// =============================================
// 学习小组类型定义
// =============================================
export interface StudyGroup {
  id: number;
  name: string;
  description: string | null;
  owner_id: number;
  goal_type: 'words' | 'days' | 'accuracy' | null;
  goal_target: number | null;
  visibility: 'public' | 'private';
  invite_code: string | null;
  member_count: number;
  max_members: number;
  created_at: Date;
  updated_at: Date;
}

export interface GroupMember {
  id: number;
  group_id: number;
  user_id: number;
  role: 'owner' | 'admin' | 'member';
  weekly_contribution: number;
  total_contribution: number;
  streak_days: number;
  remind_opt_in: boolean;
  last_checkin: Date | null;
  join_date: Date;
}

// =============================================
// 查询：获取用户加入的小组列表
// =============================================
export const findByUserId = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT g.*, gm.role, gm.weekly_contribution, gm.total_contribution, gm.streak_days
    FROM study_groups g
    JOIN group_members gm ON g.id = gm.group_id
    WHERE gm.user_id = ?
    ORDER BY gm.join_date DESC
  `, [userId]);
};

// =============================================
// 查询：获取用户的小组（作为创建者）
// =============================================
export const findOwnedByUserId = async (userId: number): Promise<any[]> => {
  return query(`
    SELECT g.*, gm.role, gm.weekly_contribution, gm.total_contribution, gm.streak_days,
           (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) as member_count
    FROM study_groups g
    JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = g.owner_id
    WHERE g.owner_id = ?
    ORDER BY g.created_at DESC
  `, [userId]);
};

// =============================================
// 查询：获取公开小组列表
// =============================================
export const findPublic = async (userId: number, limit: number = 20, offset: number = 0): Promise<any[]> => {
  return query(`
    SELECT g.*,
           (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) as member_count,
           (SELECT username FROM users WHERE id = g.owner_id) as owner_name
    FROM study_groups g
    WHERE g.visibility = 'public'
    AND g.id NOT IN (
      SELECT group_id FROM group_members WHERE user_id = ?
    )
    ORDER BY member_count DESC, g.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);
};

// =============================================
// 查询：根据ID获取小组详情
// =============================================
export const findById = async (groupId: number): Promise<any | null> => {
  const results = await query(`
    SELECT g.*,
           u.username as owner_name, u.avatar_url as owner_avatar
    FROM study_groups g
    JOIN users u ON g.owner_id = u.id
    WHERE g.id = ?
  `, [groupId]);
  return results.length > 0 ? results[0] : null;
};

// =============================================
// 查询：根据邀请码获取小组
// =============================================
export const findByInviteCode = async (inviteCode: string): Promise<StudyGroup | null> => {
  const results = await query<StudyGroup>(
    'SELECT * FROM study_groups WHERE invite_code = ?',
    [inviteCode]
  );
  return results.length > 0 ? results[0] : null;
};

// =============================================
// 创建：创建学习小组
// =============================================
export const create = async (input: {
  name: string;
  description?: string;
  ownerId: number;
  goalType?: 'words' | 'days' | 'accuracy';
  goalTarget?: number;
  visibility?: 'public' | 'private';
  maxMembers?: number;
}): Promise<StudyGroup> => {
  const inviteCode = `ENGP-${generateRandomCode(4)}-${generateRandomCode(4)}`;

  const result = await execute(`
    INSERT INTO study_groups
    (name, description, owner_id, goal_type, goal_target, visibility, invite_code, max_members)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    input.name,
    input.description || null,
    input.ownerId,
    input.goalType || null,
    input.goalTarget || null,
    input.visibility || 'private',
    inviteCode,
    input.maxMembers || 50
  ]);

  const groups = await query<StudyGroup>('SELECT * FROM study_groups WHERE id = ?', [result.insertId]);
  return groups[0];
};

// =============================================
// 更新：更新小组信息
// =============================================
export const update = async (groupId: number, userId: number, input: {
  name?: string;
  description?: string;
  goalType?: 'words' | 'days' | 'accuracy';
  goalTarget?: number;
  visibility?: 'public' | 'private';
  maxMembers?: number;
}): Promise<void> => {
  const fields: string[] = [];
  const values: any[] = [];

  if (input.name !== undefined) {
    fields.push('name = ?');
    values.push(input.name);
  }
  if (input.description !== undefined) {
    fields.push('description = ?');
    values.push(input.description);
  }
  if (input.goalType !== undefined) {
    fields.push('goal_type = ?');
    values.push(input.goalType);
  }
  if (input.goalTarget !== undefined) {
    fields.push('goal_target = ?');
    values.push(input.goalTarget);
  }
  if (input.visibility !== undefined) {
    fields.push('visibility = ?');
    values.push(input.visibility);
  }
  if (input.maxMembers !== undefined) {
    fields.push('max_members = ?');
    values.push(input.maxMembers);
  }

  if (fields.length === 0) return;

  values.push(groupId, userId);

  await execute(
    `UPDATE study_groups SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND owner_id = ?`,
    values
  );
};

// =============================================
// 删除：解散小组（仅群主）
// =============================================
export const deleteGroup = async (groupId: number, userId: number): Promise<void> => {
  await execute(
    'DELETE FROM study_groups WHERE id = ? AND owner_id = ?',
    [groupId, userId]
  );
};

// =============================================
// 成员管理：加入小组
// =============================================
export const join = async (groupId: number, userId: number): Promise<void> => {
  await execute(
    'INSERT INTO group_members (group_id, user_id, role, join_date) VALUES (?, ?, "member", NOW())',
    [groupId, userId]
  );
};

// =============================================
// 成员管理：退出小组
// =============================================
export const leave = async (groupId: number, userId: number): Promise<void> => {
  await execute(
    'DELETE FROM group_members WHERE group_id = ? AND user_id = ? AND role != "owner"',
    [groupId, userId]
  );
};

// =============================================
// 成员管理：获取小组成员列表
// =============================================
export const getMembers = async (groupId: number): Promise<any[]> => {
  return query(`
    SELECT gm.*, u.username, u.email, u.avatar_url, u.total_words, u.streak_days
    FROM group_members gm
    JOIN users u ON gm.user_id = u.id
    WHERE gm.group_id = ?
    ORDER BY
      FIELD(gm.role, 'owner', 'admin', 'member'),
      gm.weekly_contribution DESC
  `, [groupId]);
};

// =============================================
// 成员管理：获取成员角色
// =============================================
export const getMemberRole = async (groupId: number, userId: number): Promise<string | null> => {
  const results = await query<GroupMember>(
    'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
    [groupId, userId]
  );
  return results.length > 0 ? results[0].role : null;
};

// =============================================
// 成员管理：检查是否为成员
// =============================================
export const isMember = async (groupId: number, userId: number): Promise<boolean> => {
  const results = await query(
    'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
    [groupId, userId]
  );
  return results.length > 0;
};

// =============================================
// 成员管理：设置管理员
// =============================================
export const setAdmin = async (groupId: number, targetUserId: number, adminUserId: number): Promise<void> => {
  // 检查调用者是否为群主或管理员
  const role = await getMemberRole(groupId, adminUserId);
  if (role !== 'owner' && role !== 'admin') {
    throw new Error('Only owner or admin can set admin');
  }

  await execute(
    'UPDATE group_members SET role = "admin" WHERE group_id = ? AND user_id = ?',
    [groupId, targetUserId]
  );
};

// =============================================
// 成员管理：移除管理员
// =============================================
export const removeAdmin = async (groupId: number, targetUserId: number, adminUserId: number): Promise<void> => {
  const role = await getMemberRole(groupId, adminUserId);
  if (role !== 'owner') {
    throw new Error('Only owner can remove admin');
  }

  await execute(
    'UPDATE group_members SET role = "member" WHERE group_id = ? AND user_id = ?',
    [groupId, targetUserId]
  );
};

// =============================================
// 成员管理：移除成员（管理员或群主）
// =============================================
export const removeMember = async (groupId: number, targetUserId: number, adminUserId: number): Promise<void> => {
  const role = await getMemberRole(groupId, adminUserId);
  if (role !== 'owner' && role !== 'admin') {
    throw new Error('Only owner or admin can remove members');
  }

  await execute(
    'DELETE FROM group_members WHERE group_id = ? AND user_id = ? AND role != "owner"',
    [groupId, targetUserId]
  );
};

// =============================================
// 打卡：更新打卡状态
// =============================================
export const checkIn = async (groupId: number, userId: number): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 检查今天是否已打卡
  const member = await query<GroupMember>(
    'SELECT last_checkin, streak_days FROM group_members WHERE group_id = ? AND user_id = ?',
    [groupId, userId]
  );

  let newStreak = 0;
  if (member.length > 0 && member[0].last_checkin) {
    const lastCheckin = new Date(member[0].last_checkin);
    lastCheckin.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (lastCheckin.getTime() === today.getTime()) {
      // 今天已打卡，不更新连续天数
      newStreak = member[0].streak_days;
    } else if (lastCheckin.getTime() === yesterday.getTime()) {
      // 昨天打卡，连续天数+1
      newStreak = member[0].streak_days + 1;
    } else {
      // 连续打卡中断，重置为1
      newStreak = 1;
    }
  } else {
    newStreak = 1;
  }

  await execute(`
    UPDATE group_members
    SET last_checkin = CURDATE(), streak_days = ?
    WHERE group_id = ? AND user_id = ?
  `, [newStreak, groupId, userId]);
};

// =============================================
// 打卡：更新贡献值
// =============================================
export const updateContribution = async (
  groupId: number,
  userId: number,
  wordsLearned: number
): Promise<void> => {
  await execute(`
    UPDATE group_members
    SET weekly_contribution = weekly_contribution + ?,
        total_contribution = total_contribution + ?
    WHERE group_id = ? AND user_id = ?
  `, [wordsLearned, wordsLearned, groupId, userId]);
};

// =============================================
// 打卡：重置每周贡献
// =============================================
export const resetWeeklyContribution = async (groupId: number): Promise<void> => {
  await execute(
    'UPDATE group_members SET weekly_contribution = 0 WHERE group_id = ?',
    [groupId]
  );
};

// =============================================
// 提醒设置：更新打卡提醒开关
// =============================================
export const updateRemindOptIn = async (
  groupId: number,
  userId: number,
  optIn: boolean
): Promise<void> => {
  await execute(
    'UPDATE group_members SET remind_opt_in = ? WHERE group_id = ? AND user_id = ?',
    [optIn, groupId, userId]
  );
};

// =============================================
// 统计：获取小组成员统计数据
// =============================================
export const getMemberStats = async (groupId: number, userId: number): Promise<any | null> => {
  const results = await query(`
    SELECT weekly_contribution, total_contribution, streak_days, last_checkin, remind_opt_in
    FROM group_members
    WHERE group_id = ? AND user_id = ?
  `, [groupId, userId]);
  return results.length > 0 ? results[0] : null;
};

// =============================================
// 目标状态计算：基于目标值和成员贡献动态计算
// =============================================
export const calculateGoalStatus = async (groupId: number): Promise<{
  goalStatus: 'pending' | 'active' | 'achieved' | 'failed';
  totalContribution: number;
  goalTarget: number | null;
  progress: number;
}> => {
  const group = await findById(groupId);
  if (!group) {
    throw new Error('Group not found');
  }

  const members = await getMembers(groupId);

  // 计算总贡献
  const totalContribution = members.reduce((sum, m) => sum + m.total_contribution, 0);

  // 如果没有设置目标，返回 pending
  if (!group.goal_target || !group.goal_type) {
    return {
      goalStatus: 'pending',
      totalContribution,
      goalTarget: null,
      progress: 0
    };
  }

  // 计算进度
  const progress = Math.min(100, Math.round((totalContribution / group.goal_target) * 100));

  // 判断目标状态
  let goalStatus: 'pending' | 'active' | 'achieved' | 'failed';

  if (progress >= 100) {
    goalStatus = 'achieved';
  } else if (totalContribution > 0) {
    goalStatus = 'active';
  } else {
    goalStatus = 'pending';
  }

  return {
    goalStatus,
    totalContribution,
    goalTarget: group.goal_target,
    progress
  };
};

// =============================================
// 生成随机邀请码
// =============================================
const generateRandomCode = (length: number): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};
