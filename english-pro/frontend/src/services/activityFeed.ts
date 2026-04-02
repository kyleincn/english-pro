/**
 * 活动动态 API 服务
 */
import axios from 'axios';

const API_BASE = '/api';

export type ActivityType = 'study' | 'challenge' | 'group' | 'streak' | 'achievement';
export type Visibility = 'public' | 'friends' | 'group' | 'private';

export interface Activity {
  id: number;
  user_id: number;
  username: string;
  avatar_url?: string;
  activity_type: ActivityType;
  content: Record<string, unknown>;
  activity_text: string;
  visibility: Visibility;
  xp_earned?: number;
  created_at: string;
  group_id?: number;
  group_name?: string;
  challenge_id?: number;
  is_unread?: boolean;
}

export interface ActivityStats {
  total: number;
  today: number;
  thisWeek: number;
}

// 获取动态流（首页）
export const getActivityFeed = async (limit = 20, offset = 0): Promise<{ activities: Activity[]; total: number }> => {
  const response = await axios.get(`${API_BASE}/activity-feed`, { params: { limit, offset } });
  return response.data;
};

// 获取好友动态
export const getFriendsActivityFeed = async (limit = 20): Promise<{ activities: Activity[]; total: number }> => {
  const response = await axios.get(`${API_BASE}/activity-feed/friends`, { params: { limit } });
  return response.data;
};

// 获取小组动态
export const getGroupActivityFeed = async (groupId: number, limit = 20): Promise<{ activities: Activity[]; total: number }> => {
  const response = await axios.get(`${API_BASE}/activity-feed/group/${groupId}`, { params: { limit } });
  return response.data;
};

// 获取用户动态历史
export const getUserActivityFeed = async (userId: number, limit = 50): Promise<{ activities: Activity[]; total: number }> => {
  const response = await axios.get(`${API_BASE}/activity-feed/user/${userId}`, { params: { limit } });
  return response.data;
};

// 删除动态
export const deleteActivity = async (activityId: number): Promise<void> => {
  await axios.delete(`${API_BASE}/activity-feed/${activityId}`);
};

// 获取动态统计
export const getActivityStats = async (): Promise<ActivityStats> => {
  const response = await axios.get(`${API_BASE}/activity-feed/stats`);
  return response.data;
};
