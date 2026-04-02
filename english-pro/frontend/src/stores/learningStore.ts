import { create } from 'zustand';
import type { Word, Wordset } from '../types';
import * as wordService from '../services/word';

interface LearningState {
  // 词库
  wordsets: Wordset[];
  currentWordset: Wordset | null;
  
  // 学习
  words: Word[];
  currentWordIndex: number;
  currentWord: Word | null;
  isFlipped: boolean;
  learnedCount: number;
  
  // 状态
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchWordsets: () => Promise<void>;
  setCurrentWordset: (wordset: Wordset) => void;
  fetchTodayWords: (wordsetId: number, count?: number) => Promise<void>;
  nextWord: () => void;
  flipCard: () => void;
  submitAnswer: (isCorrect: boolean) => Promise<void>;
  resetLearning: () => void;
  clearError: () => void;
}

export const useLearningStore = create<LearningState>((set, get) => ({
  wordsets: [],
  currentWordset: null,
  words: [],
  currentWordIndex: 0,
  currentWord: null,
  isFlipped: false,
  learnedCount: 0,
  isLoading: false,
  error: null,

  fetchWordsets: async () => {
    set({ isLoading: true, error: null });
    try {
      const wordsets = await wordService.getWordsets();
      set({ wordsets, isLoading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '获取词库失败', 
        isLoading: false 
      });
    }
  },

  setCurrentWordset: (wordset: Wordset) => {
    set({ currentWordset: wordset });
  },

  fetchTodayWords: async (wordsetId: number, count: number = 20) => {
    set({ isLoading: true, error: null });
    try {
      const words = await wordService.getTodayWords(wordsetId, count);
      set({ 
        words, 
        currentWordIndex: 0,
        currentWord: words.length > 0 ? words[0] : null,
        isFlipped: false,
        learnedCount: 0,
        isLoading: false 
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '获取单词失败', 
        isLoading: false 
      });
    }
  },

  nextWord: () => {
    const { words, currentWordIndex } = get();
    const nextIndex = currentWordIndex + 1;
    
    if (nextIndex < words.length) {
      set({ 
        currentWordIndex: nextIndex,
        currentWord: words[nextIndex],
        isFlipped: false
      });
    }
  },

  flipCard: () => {
    set((state) => ({ isFlipped: !state.isFlipped }));
  },

  submitAnswer: async (isCorrect: boolean) => {
    const { currentWord, learnedCount } = get();
    if (!currentWord) return;

    try {
      await wordService.submitLearning({
        wordId: currentWord.id,
        isCorrect
      });
      
      set({ learnedCount: learnedCount + 1 });
      
      // 自动进入下一个单词
      setTimeout(() => {
        get().nextWord();
      }, 300);
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '提交学习记录失败' 
      });
    }
  },

  resetLearning: () => {
    set({
      words: [],
      currentWordIndex: 0,
      currentWord: null,
      isFlipped: false,
      learnedCount: 0
    });
  },

  clearError: () => set({ error: null })
}));
