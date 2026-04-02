import { create } from 'zustand';
import { api } from '../utils/api';

export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  username: string;
  avatar_url?: string;
  total_words: number;
  streak_days: number;
  total_xp: number;
}

export interface MyRankInfo {
  type: string;
  rank: number;
  stats: {
    total_words: number;
    streak_days: number;
    total_xp: number;
  };
}

interface LeaderboardState {
  entries: LeaderboardEntry[];
  myRank: MyRankInfo | null;
  currentType: 'words' | 'streak' | 'xp';
  page: number;
  totalPages: number;
  isLoading: boolean;
  error: string | null;

  // Actions
  setType: (type: 'words' | 'streak' | 'xp') => void;
  fetchLeaderboard: () => Promise<void>;
  fetchMyRank: () => Promise<void>;
  setPage: (page: number) => void;
  reset: () => void;
}

const initialState = {
  entries: [],
  myRank: null,
  currentType: 'xp' as const,
  page: 1,
  totalPages: 1,
  isLoading: false,
  error: null,
};

export const useLeaderboardStore = create<LeaderboardState>((set, get) => ({
  ...initialState,

  setType: (type) => {
    set({ currentType: type, page: 1, entries: [] });
    get().fetchLeaderboard();
    get().fetchMyRank();
  },

  fetchLeaderboard: async () => {
    const { currentType, page } = get();
    set({ isLoading: true, error: null });

    try {
      const response = await api.get('/leaderboard', {
        params: { type: currentType, page, limit: 10 }
      });

      set({
        entries: response.data.entries || [],
        totalPages: response.data.totalPages || 1,
        isLoading: false,
      });
    } catch (error: any) {
      console.error('Failed to fetch leaderboard:', error);
      set({
        error: error.response?.data?.message || 'Failed to load leaderboard',
        isLoading: false,
      });
    }
  },

  fetchMyRank: async () => {
    const { currentType } = get();

    try {
      const response = await api.get('/leaderboard/me', {
        params: { type: currentType }
      });

      set({ myRank: response.data });
    } catch (error: any) {
      console.error('Failed to fetch my rank:', error);
    }
  },

  setPage: (page) => {
    set({ page });
    get().fetchLeaderboard();
  },

  reset: () => {
    set(initialState);
  },
}));
