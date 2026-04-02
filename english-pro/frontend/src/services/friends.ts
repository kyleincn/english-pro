/**
 * 好友系统 API 服务
 */
import axios from 'axios';

const API_BASE = '/api';

export interface FriendUser {
  id: number;
  username: string;
  email?: string;
  avatar_url: string | null;
  total_words: number;
  streak_days: number;
  last_study_date?: string;
  friend_since?: string;
}

export interface FriendRequest {
  id: number;
  username: string;
  avatar_url: string | null;
  total_words: number;
  streak_days: number;
  friendship_id: number;
  applied_at: string;
}

export interface FriendStats {
  friendCount: number;
  pendingCount: number;
}

// 获取好友列表
export const getFriends = async (): Promise<FriendUser[]> => {
  const response = await axios.get(`${API_BASE}/friends`);
  return response.data.friends || [];
};

// 获取待处理申请
export const getFriendRequests = async (): Promise<{ received: FriendRequest[]; sent: FriendRequest[] }> => {
  const response = await axios.get(`${API_BASE}/friends/requests`);
  return response.data;
};

// 搜索用户
export const searchUsers = async (query: string, limit = 20): Promise<FriendUser[]> => {
  const response = await axios.get(`${API_BASE}/friends/search`, { params: { q: query, limit } });
  return response.data.users || [];
};

// 发送好友申请
export const sendFriendRequest = async (friendId: number): Promise<void> => {
  await axios.post(`${API_BASE}/friends/request`, { friendId });
};

// 接受好友申请
export const acceptFriendRequest = async (friendshipId: number): Promise<void> => {
  await axios.post(`${API_BASE}/friends/requests/${friendshipId}/accept`);
};

// 拒绝好友申请
export const rejectFriendRequest = async (friendshipId: number): Promise<void> => {
  await axios.post(`${API_BASE}/friends/requests/${friendshipId}/reject`);
};

// 删除好友
export const removeFriend = async (friendId: number): Promise<void> => {
  await axios.delete(`${API_BASE}/friends/${friendId}`);
};

// 拉黑用户
export const blockUser = async (userId: number): Promise<void> => {
  await axios.post(`${API_BASE}/friends/block`, { userId });
};

// 解除拉黑
export const unblockUser = async (userId: number): Promise<void> => {
  await axios.post(`${API_BASE}/friends/unblock`, { userId });
};

// 创建邀请码
export const createInviteCode = async (expiresInHours = 24): Promise<{ inviteCode: string; expiresAt: string }> => {
  const response = await axios.post(`${API_BASE}/friends/invite-code`, { expiresInHours });
  return response.data;
};

// 使用邀请码
export const useInviteCode = async (inviteCode: string): Promise<void> => {
  await axios.post(`${API_BASE}/friends/use-invite-code`, { inviteCode });
};

// 获取好友统计
export const getFriendStats = async (): Promise<FriendStats> => {
  const response = await axios.get(`${API_BASE}/friends/stats`);
  return response.data;
};
