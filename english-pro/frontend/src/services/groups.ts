/**
 * 学习小组 API 服务
 */
import axios from 'axios';

const API_BASE = '/api';

export type GroupRole = 'owner' | 'admin' | 'member';
export type Visibility = 'public' | 'private';
export type GoalStatus = 'pending' | 'active' | 'achieved' | 'failed';
export type GoalType = 'words' | 'days' | 'accuracy';

export interface Group {
  id: number;
  name: string;
  description?: string;
  owner_id: number;
  visibility: Visibility;
  invite_code: string;
  member_count: number;
  goal_type: GoalType;
  goal_target: number;
  goal_status?: GoalStatus;
  progress?: number;
  max_members?: number;
  created_at: string;
  my_role?: GroupRole;
}

export interface GroupMember {
  id: number;
  user_id: number;
  username: string;
  avatar_url?: string;
  role: GroupRole;
  join_date: string;
  weekly_contribution: number;
  total_contribution: number;
  checkin_streak: number;
  last_checkin?: string;
  remind_opt_in: boolean;
}

export interface GroupStats {
  total: number;
  active: number;
  completed: number;
}

// 获取我的小组列表
export const getMyGroups = async (): Promise<Group[]> => {
  const response = await axios.get(`${API_BASE}/groups`);
  return response.data.groups || response.data || [];
};

// 获取公开小组列表
export const getPublicGroups = async (limit = 20, offset = 0): Promise<{ groups: Group[]; total: number }> => {
  const response = await axios.get(`${API_BASE}/groups/public`, { params: { limit, offset } });
  return response.data;
};

// 获取小组详情
export const getGroupDetail = async (groupId: number): Promise<Group> => {
  const response = await axios.get(`${API_BASE}/groups/${groupId}`);
  return response.data;
};

// 创建小组
export const createGroup = async (data: {
  name: string;
  description?: string;
  goalType: GoalType;
  goalTarget: number;
  visibility: Visibility;
  maxMembers?: number;
}): Promise<Group> => {
  const response = await axios.post(`${API_BASE}/groups`, {
    name: data.name,
    description: data.description,
    goalType: data.goalType,
    goalTarget: data.goalTarget,
    visibility: data.visibility,
    maxMembers: data.maxMembers || 50,
  });
  return response.data.group || response.data;
};

// 更新小组信息
export const updateGroup = async (groupId: number, data: Partial<Group>): Promise<void> => {
  await axios.put(`${API_BASE}/groups/${groupId}`, data);
};

// 解散小组
export const deleteGroup = async (groupId: number): Promise<void> => {
  await axios.delete(`${API_BASE}/groups/${groupId}`);
};

// 通过邀请码加入小组
export const joinGroupByCode = async (inviteCode: string): Promise<void> => {
  await axios.post(`${API_BASE}/groups/join`, { inviteCode });
};

// 退出小组
export const leaveGroup = async (groupId: number): Promise<void> => {
  await axios.post(`${API_BASE}/groups/${groupId}/leave`);
};

// 获取小组成员列表
export const getGroupMembers = async (groupId: number): Promise<GroupMember[]> => {
  const response = await axios.get(`${API_BASE}/groups/${groupId}/members`);
  return response.data.members || response.data || [];
};

// 打卡
export const checkin = async (groupId: number): Promise<{ streakDays: number }> => {
  const response = await axios.post(`${API_BASE}/groups/${groupId}/checkin`);
  return response.data;
};

// 更新贡献值
export const updateContribution = async (groupId: number, wordsLearned: number): Promise<void> => {
  await axios.post(`${API_BASE}/groups/${groupId}/contribution`, { wordsLearned });
};

// 更新提醒设置
export const updateRemindSetting = async (groupId: number, optIn: boolean): Promise<void> => {
  await axios.post(`${API_BASE}/groups/${groupId}/remind`, { optIn });
};

// 设置管理员
export const setAdmin = async (groupId: number, userId: number): Promise<void> => {
  await axios.post(`${API_BASE}/groups/${groupId}/set-admin`, { userId });
};

// 移除管理员
export const removeAdmin = async (groupId: number, userId: number): Promise<void> => {
  await axios.post(`${API_BASE}/groups/${groupId}/remove-admin`, { userId });
};

// 移除成员
export const removeMember = async (groupId: number, userId: number): Promise<void> => {
  await axios.post(`${API_BASE}/groups/${groupId}/remove-member`, { userId });
};

// 获取我的统计
export const getMyGroupStats = async (groupId: number): Promise<{
  totalContribution: number;
  weeklyContribution: number;
  checkinStreak: number;
  rank: number;
}> => {
  const response = await axios.get(`${API_BASE}/groups/${groupId}/my-stats`);
  return response.data;
};
