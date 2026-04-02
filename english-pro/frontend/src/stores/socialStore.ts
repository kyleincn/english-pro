/**
 * 社交模块状态管理
 */
import { create } from 'zustand';
import * as friendService from '../services/friends';
import * as challengeService from '../services/challenges';
import * as groupService from '../services/groups';
import * as activityService from '../services/activityFeed';

interface SocialState {
  // 好友相关
  friends: friendService.FriendUser[];
  friendRequests: { received: friendService.FriendRequest[]; sent: friendService.FriendRequest[] };
  friendStats: friendService.FriendStats | null;
  
  // 挑战相关
  challenges: challengeService.Challenge[];
  pendingChallenges: challengeService.Challenge[];
  activeChallenges: challengeService.Challenge[];
  challengeStats: challengeService.ChallengeStats | null;
  
  // 小组相关
  myGroups: groupService.Group[];
  publicGroups: groupService.Group[];
  currentGroup: groupService.Group | null;
  groupMembers: groupService.GroupMember[];
  
  // 动态相关
  activities: activityService.Activity[];
  activityStats: activityService.ActivityStats | null;
  
  // UI状态
  isLoading: boolean;
  error: string | null;
  
  // 好友操作
  fetchFriends: () => Promise<void>;
  fetchFriendRequests: () => Promise<void>;
  fetchFriendStats: () => Promise<void>;
  sendFriendRequest: (friendId: number) => Promise<void>;
  acceptFriendRequest: (friendshipId: number) => Promise<void>;
  rejectFriendRequest: (friendshipId: number) => Promise<void>;
  removeFriend: (friendId: number) => Promise<void>;
  blockUser: (userId: number) => Promise<void>;
  createInviteCode: () => Promise<string>;
  useInviteCode: (code: string) => Promise<void>;
  
  // 挑战操作
  fetchChallenges: (status?: challengeService.ChallengeStatus) => Promise<void>;
  fetchPendingChallenges: () => Promise<void>;
  fetchActiveChallenges: () => Promise<void>;
  fetchChallengeStats: () => Promise<void>;
  createChallenge: (data: {
    challengedId: number;
    challengeType: challengeService.ChallengeType;
    periodType: challengeService.PeriodType;
    goal: number;
  }) => Promise<void>;
  acceptChallenge: (challengeId: number) => Promise<void>;
  declineChallenge: (challengeId: number) => Promise<void>;
  cancelChallenge: (challengeId: number) => Promise<void>;
  
  // 小组操作
  fetchMyGroups: () => Promise<void>;
  fetchPublicGroups: () => Promise<void>;
  fetchGroupDetail: (groupId: number) => Promise<void>;
  fetchGroupMembers: (groupId: number) => Promise<void>;
  createGroup: (data: {
    name: string;
    description?: string;
    goalType: groupService.GoalType;
    goalTarget: number;
    visibility: groupService.Visibility;
  }) => Promise<void>;
  joinGroupByCode: (inviteCode: string) => Promise<void>;
  leaveGroup: (groupId: number) => Promise<void>;
  checkin: (groupId: number) => Promise<void>;
  
  // 动态操作
  fetchActivities: (limit?: number) => Promise<void>;
  fetchFriendsActivities: () => Promise<void>;
  
  // 通用
  setError: (error: string | null) => void;
}

export const useSocialStore = create<SocialState>((set, get) => ({
  // 初始状态
  friends: [],
  friendRequests: { received: [], sent: [] },
  friendStats: null,
  challenges: [],
  pendingChallenges: [],
  activeChallenges: [],
  challengeStats: null,
  myGroups: [],
  publicGroups: [],
  currentGroup: null,
  groupMembers: [],
  activities: [],
  activityStats: null,
  isLoading: false,
  error: null,
  
  // 好友操作
  fetchFriends: async () => {
    set({ isLoading: true });
    try {
      const friends = await friendService.getFriends();
      set({ friends, isLoading: false });
    } catch (error) {
      set({ error: '获取好友列表失败', isLoading: false });
    }
  },
  
  fetchFriendRequests: async () => {
    try {
      const friendRequests = await friendService.getFriendRequests();
      set({ friendRequests });
    } catch (error) {
      set({ error: '获取好友申请失败' });
    }
  },
  
  fetchFriendStats: async () => {
    try {
      const friendStats = await friendService.getFriendStats();
      set({ friendStats });
    } catch (error) {
      set({ error: '获取好友统计失败' });
    }
  },
  
  sendFriendRequest: async (friendId: number) => {
    try {
      await friendService.sendFriendRequest(friendId);
      await get().fetchFriendRequests();
    } catch (error) {
      set({ error: '发送好友申请失败' });
      throw error;
    }
  },
  
  acceptFriendRequest: async (friendshipId: number) => {
    try {
      await friendService.acceptFriendRequest(friendshipId);
      await get().fetchFriendRequests();
      await get().fetchFriends();
      await get().fetchFriendStats();
    } catch (error) {
      set({ error: '接受好友申请失败' });
      throw error;
    }
  },
  
  rejectFriendRequest: async (friendshipId: number) => {
    try {
      await friendService.rejectFriendRequest(friendshipId);
      await get().fetchFriendRequests();
    } catch (error) {
      set({ error: '拒绝好友申请失败' });
      throw error;
    }
  },
  
  removeFriend: async (friendId: number) => {
    try {
      await friendService.removeFriend(friendId);
      await get().fetchFriends();
      await get().fetchFriendStats();
    } catch (error) {
      set({ error: '删除好友失败' });
      throw error;
    }
  },
  
  blockUser: async (userId: number) => {
    try {
      await friendService.blockUser(userId);
      await get().fetchFriends();
    } catch (error) {
      set({ error: '拉黑用户失败' });
      throw error;
    }
  },
  
  createInviteCode: async () => {
    try {
      const result = await friendService.createInviteCode();
      return result.inviteCode;
    } catch (error) {
      set({ error: '创建邀请码失败' });
      throw error;
    }
  },
  
  useInviteCode: async (code: string) => {
    try {
      await friendService.useInviteCode(code);
      await get().fetchFriends();
      await get().fetchFriendStats();
    } catch (error) {
      set({ error: '使用邀请码失败' });
      throw error;
    }
  },
  
  // 挑战操作
  fetchChallenges: async (status?: challengeService.ChallengeStatus) => {
    set({ isLoading: true });
    try {
      const challenges = await challengeService.getChallenges(status);
      set({ challenges, isLoading: false });
    } catch (error) {
      set({ error: '获取挑战列表失败', isLoading: false });
    }
  },
  
  fetchPendingChallenges: async () => {
    try {
      const pendingChallenges = await challengeService.getPendingChallenges();
      set({ pendingChallenges });
    } catch (error) {
      set({ error: '获取待处理挑战失败' });
    }
  },
  
  fetchActiveChallenges: async () => {
    try {
      const activeChallenges = await challengeService.getActiveChallenges();
      set({ activeChallenges });
    } catch (error) {
      set({ error: '获取进行中挑战失败' });
    }
  },
  
  fetchChallengeStats: async () => {
    try {
      const challengeStats = await challengeService.getChallengeStats();
      set({ challengeStats });
    } catch (error) {
      set({ error: '获取挑战统计失败' });
    }
  },
  
  createChallenge: async (data) => {
    try {
      await challengeService.createChallenge(data);
      await get().fetchPendingChallenges();
    } catch (error) {
      set({ error: '发起挑战失败' });
      throw error;
    }
  },
  
  acceptChallenge: async (challengeId: number) => {
    try {
      await challengeService.acceptChallenge(challengeId);
      await get().fetchPendingChallenges();
      await get().fetchActiveChallenges();
    } catch (error) {
      set({ error: '接受挑战失败' });
      throw error;
    }
  },
  
  declineChallenge: async (challengeId: number) => {
    try {
      await challengeService.declineChallenge(challengeId);
      await get().fetchPendingChallenges();
    } catch (error) {
      set({ error: '拒绝挑战失败' });
      throw error;
    }
  },
  
  cancelChallenge: async (challengeId: number) => {
    try {
      await challengeService.cancelChallenge(challengeId);
      await get().fetchChallenges();
    } catch (error) {
      set({ error: '取消挑战失败' });
      throw error;
    }
  },
  
  // 小组操作
  fetchMyGroups: async () => {
    set({ isLoading: true });
    try {
      const myGroups = await groupService.getMyGroups();
      set({ myGroups, isLoading: false });
    } catch (error) {
      set({ error: '获取我的小组失败', isLoading: false });
    }
  },
  
  fetchPublicGroups: async () => {
    try {
      const result = await groupService.getPublicGroups();
      set({ publicGroups: result.groups });
    } catch (error) {
      set({ error: '获取公开小组失败' });
    }
  },
  
  fetchGroupDetail: async (groupId: number) => {
    set({ isLoading: true });
    try {
      const currentGroup = await groupService.getGroupDetail(groupId);
      set({ currentGroup, isLoading: false });
    } catch (error) {
      set({ error: '获取小组详情失败', isLoading: false });
    }
  },
  
  fetchGroupMembers: async (groupId: number) => {
    try {
      const groupMembers = await groupService.getGroupMembers(groupId);
      set({ groupMembers });
    } catch (error) {
      set({ error: '获取小组成员失败' });
    }
  },
  
  createGroup: async (data) => {
    try {
      await groupService.createGroup(data);
      await get().fetchMyGroups();
    } catch (error) {
      set({ error: '创建小组失败' });
      throw error;
    }
  },
  
  joinGroupByCode: async (inviteCode: string) => {
    try {
      await groupService.joinGroupByCode(inviteCode);
      await get().fetchMyGroups();
    } catch (error) {
      set({ error: '加入小组失败' });
      throw error;
    }
  },
  
  leaveGroup: async (groupId: number) => {
    try {
      await groupService.leaveGroup(groupId);
      await get().fetchMyGroups();
    } catch (error) {
      set({ error: '退出小组失败' });
      throw error;
    }
  },
  
  checkin: async (groupId: number) => {
    try {
      await groupService.checkin(groupId);
      await get().fetchGroupDetail(groupId);
      await get().fetchGroupMembers(groupId);
    } catch (error) {
      set({ error: '打卡失败' });
      throw error;
    }
  },
  
  // 动态操作
  fetchActivities: async (limit = 20) => {
    set({ isLoading: true });
    try {
      const result = await activityService.getActivityFeed(limit);
      set({ activities: result.activities, isLoading: false });
    } catch (error) {
      set({ error: '获取动态失败', isLoading: false });
    }
  },
  
  fetchFriendsActivities: async () => {
    try {
      const result = await activityService.getFriendsActivityFeed();
      set({ activities: result.activities });
    } catch (error) {
      set({ error: '获取好友动态失败' });
    }
  },
  
  // 通用
  setError: (error: string | null) => set({ error }),
}));
