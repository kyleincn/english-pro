// 学习日历状态管理
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 学习记录接口
export interface LearningRecord {
  date: string; // YYYY-MM-DD
  wordCount: number; // 学习单词数
  duration: number; // 学习时长（分钟）
  correctRate: number; // 正确率
  activities: LearningActivity[]; // 学习活动
  words: string[]; // 学习的单词
}

// 学习活动接口
export interface LearningActivity {
  type: 'flashcard' | 'quiz' | 'review' | 'dictation';
  name: string; // 活动名称
  detail: string; // 活动详情
  time: string; // HH:mm
}

// 月份统计数据接口
export interface MonthlyStats {
  studyDays: number; // 学习天数
  wordCount: number; // 学习单词数
  duration: number; // 学习时长（分钟）
  correctRate: number; // 平均正确率
}

interface CalendarState {
  // 状态
  currentMonth: { year: number; month: number };
  currentView: 'month' | 'week';
  records: Map<string, LearningRecord>;
  selectedDate: string | null;
  showModal: boolean;

  // 计算属性
  getTodayRecord: () => LearningRecord | undefined;
  getMonthRecords: (year: number, month: number) => LearningRecord[];
  getMonthlyStats: (year: number, month: number) => MonthlyStats;
  getStreakDays: () => number;

  // Actions
  setCurrentMonth: (month: { year: number; month: number }) => void;
  setCurrentView: (view: 'month' | 'week') => void;
  addRecord: (record: LearningRecord) => void;
  updateRecord: (date: string, record: Partial<LearningRecord>) => void;
  getRecord: (date: string) => LearningRecord | undefined;
  setSelectedDate: (date: string | null) => void;
  setShowModal: (show: boolean) => void;
  goToToday: () => void;
}

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      // 初始状态
      currentMonth: {
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      },
      currentView: 'month',
      records: new Map<string, LearningRecord>(),
      selectedDate: null,
      showModal: false,

      // 计算属性方法
      getTodayRecord: () => {
        const today = new Date();
        const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        return get().records.get(dateStr);
      },

      getMonthRecords: (year, month) => {
        const records: LearningRecord[] = [];
        const prefix = `${year}-${String(month).padStart(2, '0')}`;
        get().records.forEach((record, date) => {
          if (date.startsWith(prefix)) {
            records.push(record);
          }
        });
        return records.sort((a, b) => a.date.localeCompare(b.date));
      },

      getMonthlyStats: (year, month) => {
        const records = get().getMonthRecords(year, month);
        if (records.length === 0) {
          return { studyDays: 0, wordCount: 0, duration: 0, correctRate: 0 };
        }

        const totalWords = records.reduce((sum, r) => sum + r.wordCount, 0);
        const totalDuration = records.reduce((sum, r) => sum + r.duration, 0);
        const avgCorrectRate = records.reduce((sum, r) => sum + r.correctRate, 0) / records.length;

        return {
          studyDays: records.length,
          wordCount: totalWords,
          duration: totalDuration,
          correctRate: Math.round(avgCorrectRate),
        };
      },

      getStreakDays: () => {
        const today = new Date();
        let streak = 0;
        let checkDate = new Date(today);

        // 从今天开始向前检查
        while (true) {
          const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
          const record = get().records.get(dateStr);

          // 如果今天没有记录，检查昨天是否有记录
          if (checkDate.getTime() === today.getTime()) {
            checkDate.setDate(checkDate.getDate() - 1);
            continue;
          }

          // 如果有学习记录，连续天数+1
          if (record && record.wordCount > 0) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }

        return streak;
      },

      // Actions
      setCurrentMonth: (month) => set({ currentMonth: month }),

      setCurrentView: (view) => set({ currentView: view }),

      addRecord: (record) => set((state) => {
        const newRecords = new Map(state.records);
        newRecords.set(record.date, record);
        return { records: newRecords };
      }),

      updateRecord: (date, updates) => set((state) => {
        const newRecords = new Map(state.records);
        const existing = newRecords.get(date);
        if (existing) {
          newRecords.set(date, { ...existing, ...updates });
        }
        return { records: newRecords };
      }),

      getRecord: (date) => get().records.get(date),

      setSelectedDate: (date) => set({ selectedDate: date }),

      setShowModal: (show) => set({ showModal: show }),

      goToToday: () => {
        const today = new Date();
        set({
          currentMonth: {
            year: today.getFullYear(),
            month: today.getMonth() + 1,
          },
        });
      },
    }),
    {
      name: 'calendar-storage',
      // 将Map转换为数组进行持久化
      partialize: (state) => ({
        records: Array.from(state.records.entries()),
      }),
      merge: (persistedState: any, currentState) => ({
        ...currentState,
        records: new Map(persistedState?.records || []),
      }),
    }
  )
);
