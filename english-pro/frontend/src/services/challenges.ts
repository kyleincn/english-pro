/**
 * 挑战系统 API 服务
 */
import axios from 'axios';

const API_BASE = '/api';

export type ChallengeType = 'friend' | 'class';
export type PeriodType = 'daily' | 'weekly';
export type ScoreRule = 'words_count' | 'days' | 'accuracy';
export type ChallengeStatus = 'pending' | 'active' | 'completed' | 'cancelled' | 'declined' | 'expired';

export interface Challenge {
  id: number;
  challenger_id: number;
  challenged_id: number;
  challenge_type: ChallengeType;
  period_type: PeriodType;
  goal: number;
  score_rule: ScoreRule;
  reward_xp: number;
  status: ChallengeStatus;
  challenger_progress?: number;
  challenged_progress?: number;
  challenger?: { id: number; username: string; avatar_url?: string };
  challenged?: { id: number; username: string; avatar_url?: string };
  created_at: string;
  started_at?: string;
  ended_at?: string;
  winner_id?: number;
}

export interface ChallengeStats {
  total: number;
  wins: number;
  losses: number;
  active: number;
  currentStreak: number;
  maxStreak: number;
}

// 获取挑战列表
export const getChallenges = async (status?: ChallengeStatus): Promise<Challenge[]> => {
  const response = await axios.get(`${API_BASE}/challenges`, { params: status ? { status } : undefined });
  return response.data.challenges || response.data || [];
};

// 获取待处理挑战
export const getPendingChallenges = async (): Promise<Challenge[]> => {
  const response = await axios.get(`${API_BASE}/challenges/pending`);
  return response.data.pending || response.data || [];
};

// 获取进行中挑战
export const getActiveChallenges = async (): Promise<Challenge[]> => {
  const response = await axios.get(`${API_BASE}/challenges/active`);
  return response.data.active || response.data || [];
};

// 获取挑战详情
export const getChallengeDetail = async (challengeId: number): Promise<Challenge> => {
  const response = await axios.get(`${API_BASE}/challenges/${challengeId}`);
  return response.data;
};

// 发起挑战
export const createChallenge = async (data: {
  challengedId: number;
  challengeType: ChallengeType;
  periodType: PeriodType;
  goal: number;
  scoreRule?: ScoreRule;
  rewardXp?: number;
}): Promise<Challenge> => {
  const response = await axios.post(`${API_BASE}/challenges`, {
    challengedId: data.challengedId,
    challengeType: data.challengeType,
    periodType: data.periodType,
    goal: data.goal,
    scoreRule: data.scoreRule || 'words_count',
    rewardXp: data.rewardXp || 100,
  });
  return response.data.challenge;
};

// 接受挑战
export const acceptChallenge = async (challengeId: number): Promise<void> => {
  await axios.post(`${API_BASE}/challenges/${challengeId}/accept`);
};

// 拒绝挑战
export const declineChallenge = async (challengeId: number): Promise<void> => {
  await axios.post(`${API_BASE}/challenges/${challengeId}/decline`);
};

// 取消挑战
export const cancelChallenge = async (challengeId: number): Promise<void> => {
  await axios.post(`${API_BASE}/challenges/${challengeId}/cancel`);
};

// 更新挑战进度
export const updateChallengeProgress = async (challengeId: number, progress: number): Promise<void> => {
  await axios.post(`${API_BASE}/challenges/${challengeId}/progress`, { progress });
};

// 结算挑战
export const settleChallenge = async (challengeId: number): Promise<{ winnerId: number; loserId: number; rewardXp: number }> => {
  const response = await axios.post(`${API_BASE}/challenges/${challengeId}/settle`);
  return response.data.result;
};

// 获取挑战统计
export const getChallengeStats = async (): Promise<ChallengeStats> => {
  const response = await axios.get(`${API_BASE}/challenges/stats`);
  return response.data;
};
