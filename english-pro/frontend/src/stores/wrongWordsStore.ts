// 易错词库状态管理
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 易错词接口
export interface WrongWord {
  wordId: string; // 单词ID
  word: string; // 单词
  phonetic: string; // 音标
  partOfSpeech: string; // 词性
  meaning: string; // 释义
  errorCount: number; // 错误次数
  lastErrorTime: string; // 最后错误时间（ISO格式）
  userWrongAnswer: string; // 用户错误答案
  lastCorrectAnswer: string; // 最后正确答案
  mastered: boolean; // 是否已掌握（纠错成功）
  masteredAt: string | null; // 掌握时间
}

// 筛选条件
export interface FilterOptions {
  frequency: 'all' | '3+' | '2' | '1'; // 错误次数
  search: string; // 搜索关键词
  mastered: boolean | null; // 是否已掌握
}

interface WrongWordsState {
  // 状态
  wrongWords: Map<string, WrongWord>;
  filter: FilterOptions;
  sortField: 'errorCount' | 'lastErrorTime' | 'word';
  sortOrder: 'asc' | 'desc';
  selectedWords: Set<string>; // 选中的单词ID（批量操作）

  // 计算属性
  getFilteredWords: () => WrongWord[];
  getStats: () => {
    total: number;
    frequent: number; // 错误≥3次
    todayNew: number;
    mastered: number;
  };

  // Actions
  addWrongWord: (word: WrongWord) => void;
  updateWrongWord: (wordId: string, updates: Partial<WrongWord>) => void;
  deleteWrongWord: (wordId: string) => void;
  deleteSelectedWords: () => void;
  markAsMastered: (wordId: string) => void;
  getWrongWord: (wordId: string) => WrongWord | undefined;
  setFilter: (filter: Partial<FilterOptions>) => void;
  setSort: (field: 'errorCount' | 'lastErrorTime' | 'word') => void;
  toggleWordSelection: (wordId: string) => void;
  clearSelection: () => void;
  selectAll: () => void;
  addSelectedToReview: () => void;
  addAllToReview: () => void;
}

export const useWrongWordsStore = create<WrongWordsState>()(
  persist(
    (set, get) => ({
      // 初始状态
      wrongWords: new Map<string, WrongWord>(),
      filter: {
        frequency: 'all',
        search: '',
        mastered: null,
      },
      sortField: 'errorCount',
      sortOrder: 'desc',
      selectedWords: new Set<string>(),

      // 计算属性方法
      getFilteredWords: () => {
        const state = get();
        let words = Array.from(state.wrongWords.values());

        // 搜索过滤
        if (state.filter.search) {
          const searchLower = state.filter.search.toLowerCase();
          words = words.filter(
            (w) =>
              w.word.toLowerCase().includes(searchLower) ||
              w.meaning.includes(state.filter.search)
          );
        }

        // 错误次数过滤
        if (state.filter.frequency !== 'all') {
          words = words.filter((w) => {
            if (state.filter.frequency === '3+') return w.errorCount >= 3;
            return w.errorCount === parseInt(state.filter.frequency);
          });
        }

        // 掌握状态过滤
        if (state.filter.mastered !== null) {
          words = words.filter((w) => w.mastered === state.filter.mastered);
        }

        // 排序
        words.sort((a, b) => {
          let comparison = 0;
          if (state.sortField === 'errorCount') {
            comparison = a.errorCount - b.errorCount;
          } else if (state.sortField === 'lastErrorTime') {
            comparison =
              new Date(a.lastErrorTime).getTime() - new Date(b.lastErrorTime).getTime();
          } else if (state.sortField === 'word') {
            comparison = a.word.localeCompare(b.word);
          }

          return state.sortOrder === 'asc' ? comparison : -comparison;
        });

        return words;
      },

      getStats: () => {
        const state = get();
        const words = Array.from(state.wrongWords.values());

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return {
          total: words.length,
          frequent: words.filter((w) => w.errorCount >= 3).length,
          todayNew: words.filter(
            (w) => new Date(w.lastErrorTime).getTime() >= today.getTime()
          ).length,
          mastered: words.filter((w) => w.mastered).length,
        };
      },

      // Actions
      addWrongWord: (word) => set((state) => {
        const newWrongWords = new Map(state.wrongWords);
        const existing = newWrongWords.get(word.wordId);

        if (existing) {
          // 更新现有记录
          newWrongWords.set(word.wordId, {
            ...existing,
            errorCount: existing.errorCount + 1,
            lastErrorTime: word.lastErrorTime,
            userWrongAnswer: word.userWrongAnswer,
            mastered: false,
            masteredAt: null,
          });
        } else {
          // 添加新记录
          newWrongWords.set(word.wordId, word);
        }

        return { wrongWords: newWrongWords };
      }),

      updateWrongWord: (wordId, updates) => set((state) => {
        const newWrongWords = new Map(state.wrongWords);
        const existing = newWrongWords.get(wordId);

        if (existing) {
          newWrongWords.set(wordId, { ...existing, ...updates });
        }

        return { wrongWords: newWrongWords };
      }),

      deleteWrongWord: (wordId) => set((state) => {
        const newWrongWords = new Map(state.wrongWords);
        newWrongWords.delete(wordId);
        return { wrongWords: newWrongWords };
      }),

      markAsMastered: (wordId) => set((state) => {
        const newWrongWords = new Map(state.wrongWords);
        const existing = newWrongWords.get(wordId);

        if (existing) {
          newWrongWords.set(wordId, {
            ...existing,
            mastered: true,
            masteredAt: new Date().toISOString(),
          });
        }

        return { wrongWords: newWrongWords };
      }),

      getWrongWord: (wordId) => get().wrongWords.get(wordId),

      setFilter: (filter) => set((state) => ({
        filter: { ...state.filter, ...filter },
      })),

      setSort: (field) => set((state) => ({
        sortField: field,
        sortOrder: state.sortField === field && state.sortOrder === 'asc' ? 'desc' : 'asc',
      })),

      toggleWordSelection: (wordId) => set((state) => {
        const newSelected = new Set(state.selectedWords);
        if (newSelected.has(wordId)) {
          newSelected.delete(wordId);
        } else {
          newSelected.add(wordId);
        }
        return { selectedWords: newSelected };
      }),

      clearSelection: () => set({ selectedWords: new Set() }),

      selectAll: () => set((state) => {
        const allIds = state.getFilteredWords().map((w) => w.wordId);
        return { selectedWords: new Set(allIds) };
      }),

      addSelectedToReview: () => {
        // 将选中的单词加入复习队列
        const state = get();
        const selectedWords = Array.from(state.selectedWords);

        // 这里可以调用复习队列store的addWordsToReview方法
        console.log('Adding words to review:', selectedWords);

        // 清空选择
        set({ selectedWords: new Set() });
      },

      addAllToReview: () => {
        // 将所有易错词加入复习队列
        const state = get();
        const allWords = state.getFilteredWords().map((w) => w.wordId);

        // 这里可以调用复习队列store的addWordsToReview方法
        console.log('Adding all words to review:', allWords);
      },

      deleteSelectedWords: () => {
        // 删除选中的易错词
        const state = get();
        const selectedWords = Array.from(state.selectedWords);

        set((currentState) => {
          const newWrongWords = new Map(currentState.wrongWords);
          selectedWords.forEach((wordId) => {
            newWrongWords.delete(wordId);
          });
          return {
            wrongWords: newWrongWords,
            selectedWords: new Set(),
          };
        });
      },
    }),
    {
      name: 'wrong-words-storage',
      // 将Map转换为数组进行持久化
      partialize: (state) => ({
        wrongWords: Array.from(state.wrongWords.entries()),
        filter: state.filter,
        sortField: state.sortField,
        sortOrder: state.sortOrder,
      }),
      merge: (persistedState: any, currentState) => ({
        ...currentState,
        wrongWords: new Map(persistedState?.wrongWords || []),
        filter: persistedState?.filter || currentState.filter,
        sortField: persistedState?.sortField || currentState.sortField,
        sortOrder: persistedState?.sortOrder || currentState.sortOrder,
      }),
    }
  )
);
