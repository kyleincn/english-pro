import { create } from 'zustand';
import type { UserStats, CalendarData } from '../types';
import * as userService from '../services/user';

interface DashboardState {
  // 统计数据
  stats: UserStats | null;
  calendar: CalendarData | null;
  
  // 状态
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchStats: () => Promise<void>;
  fetchCalendar: (year?: number, month?: number) => Promise<void>;
  clearError: () => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  stats: null,
  calendar: null,
  isLoading: false,
  error: null,

  fetchStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await userService.getUserStats();
      set({ stats, isLoading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '获取统计数据失败', 
        isLoading: false 
      });
    }
  },

  fetchCalendar: async (year?: number, month?: number) => {
    set({ isLoading: true, error: null });
    try {
      const calendar = await userService.getCalendar(year, month);
      set({ calendar, isLoading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '获取日历数据失败', 
        isLoading: false 
      });
    }
  },

  clearError: () => set({ error: null })
}));
