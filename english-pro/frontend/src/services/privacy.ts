/**
 * 隐私设置 API 服务
 */
import axios from 'axios';

const API_BASE = '/api';

export type Visibility = 'public' | 'friends' | 'group' | 'private';

export interface PrivacySettings {
  id: number;
  user_id: number;
  profile_visibility: Visibility;
  activity_visibility: Visibility;
  learning_stats_visibility: Visibility;
  allow_friend_requests: boolean;
  allow_group_invites: boolean;
  updated_at: string;
}

// 获取隐私设置
export const getPrivacySettings = async (): Promise<PrivacySettings> => {
  const response = await axios.get(`${API_BASE}/privacy`);
  return response.data;
};

// 更新隐私设置
export const updatePrivacySettings = async (data: {
  profileVisibility?: Visibility;
  activityVisibility?: Visibility;
  learningStatsVisibility?: Visibility;
  allowFriendRequests?: boolean;
  allowGroupInvites?: boolean;
}): Promise<PrivacySettings> => {
  const response = await axios.put(`${API_BASE}/privacy`, {
    profileVisibility: data.profileVisibility,
    activityVisibility: data.activityVisibility,
    learningStatsVisibility: data.learningStatsVisibility,
    allowFriendRequests: data.allowFriendRequests,
    allowGroupInvites: data.allowGroupInvites,
  });
  return response.data;
};

// 重置为默认设置
export const resetPrivacySettings = async (): Promise<void> => {
  await axios.post(`${API_BASE}/privacy/reset`);
};
