import { get, put } from '../utils/api';
import type { UserStats, CalendarData, User } from '../types';

// 获取用户学习统计
export const getUserStats = async (): Promise<UserStats> => {
  return get<UserStats>('/users/stats');
};

// 获取学习日历
export const getCalendar = async (
  year?: number,
  month?: number
): Promise<CalendarData> => {
  return get<CalendarData>('/users/calendar', {
    year: year || new Date().getFullYear(),
    month: month || new Date().getMonth() + 1
  });
};

// 更新用户资料
export const updateProfile = async (data: {
  username?: string;
  avatar_url?: string;
}): Promise<{ message: string; user: User }> => {
  return put<{ message: string; user: User }>('/users/profile', data);
};
