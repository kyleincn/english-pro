import { create } from 'zustand';
import type { VocabularyBookItem } from '../types';
import * as vocabularyBookService from '../services/vocabularyBook';

interface VocabularyBookState {
  // 生词本数据
  items: VocabularyBookItem[];
  total: number;
  
  // 状态
  isLoading: boolean;
  error: string | null;
  
  // 缓存（避免重复请求）
  checkedWords: Set<number>; // 已检查是否在生词本中的单词ID
  
  // Actions
  fetchVocabularyBook: (limit?: number, offset?: number) => Promise<void>;
  addToVocabularyBook: (wordId: number, note?: string) => Promise<boolean>;
  removeFromVocabularyBook: (wordId: number) => Promise<boolean>;
  checkWordInBook: (wordId: number) => Promise<boolean>;
  isWordInBook: (wordId: number) => boolean;
  clearError: () => void;
}

export const useVocabularyBookStore = create<VocabularyBookState>((set, get) => ({
  items: [],
  total: 0,
  isLoading: false,
  error: null,
  checkedWords: new Set(),

  fetchVocabularyBook: async (limit = 50, offset = 0) => {
    set({ isLoading: true, error: null });
    try {
      const response = await vocabularyBookService.getVocabularyBook(limit, offset);
      set({
        items: response.items,
        total: response.total,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || '获取生词本失败',
        isLoading: false
      });
    }
  },

  addToVocabularyBook: async (wordId: number, note?: string) => {
    set({ isLoading: true, error: null });
    try {
      await vocabularyBookService.addToVocabularyBook(wordId, note);
      set(state => ({
        checkedWords: new Set([...state.checkedWords, wordId]),
        isLoading: false
      }));
      return true;
    } catch (error: any) {
      set({
        error: error.response?.data?.message || '添加到生词本失败',
        isLoading: false
      });
      return false;
    }
  },

  removeFromVocabularyBook: async (wordId: number) => {
    set({ isLoading: true, error: null });
    try {
      await vocabularyBookService.removeFromVocabularyBook(wordId);
      set(state => ({
        items: state.items.filter(item => item.word_id !== wordId),
        total: state.total - 1,
        checkedWords: new Set([...state.checkedWords].filter(id => id !== wordId)),
        isLoading: false
      }));
      return true;
    } catch (error: any) {
      set({
        error: error.response?.data?.message || '从生词本移除失败',
        isLoading: false
      });
      return false;
    }
  },

  checkWordInBook: async (wordId: number) => {
    const { checkedWords } = get();
    
    // 如果已经检查过，直接返回缓存结果
    if (checkedWords.has(wordId)) {
      return true;
    }
    
    try {
      const response = await vocabularyBookService.checkWordInVocabularyBook(wordId);
      if (response.is_in_vocabulary_book) {
        set(state => ({
          checkedWords: new Set([...state.checkedWords, wordId])
        }));
      }
      return response.is_in_vocabulary_book;
    } catch (error) {
      return false;
    }
  },

  isWordInBook: (wordId: number) => {
    return get().checkedWords.has(wordId);
  },

  clearError: () => set({ error: null })
}));
