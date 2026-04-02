import { create } from 'zustand';
import type { ReviewOverview, LearningRecordWithWord } from '../types';
import * as reviewService from '../services/review';

interface ReviewState {
  // 复习概览
  overview: ReviewOverview | null;
  
  // 待复习单词
  dueWords: LearningRecordWithWord[];
  currentWordIndex: number;
  currentWord: LearningRecordWithWord | null;
  
  // 复习结果
  reviewedCount: number;
  correctCount: number;
  wrongCount: number;
  
  // 状态
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchOverview: () => Promise<void>;
  fetchDueWords: (limit?: number) => Promise<void>;
  nextWord: () => void;
  submitReview: (isCorrect: boolean) => Promise<void>;
  resetReview: () => void;
  clearError: () => void;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  overview: null,
  dueWords: [],
  currentWordIndex: 0,
  currentWord: null,
  reviewedCount: 0,
  correctCount: 0,
  wrongCount: 0,
  isLoading: false,
  error: null,

  fetchOverview: async () => {
    set({ isLoading: true, error: null });
    try {
      const overview = await reviewService.getReviewOverview();
      set({ overview, isLoading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '获取复习概览失败', 
        isLoading: false 
      });
    }
  },

  fetchDueWords: async (limit?: number) => {
    set({ isLoading: true, error: null });
    try {
      const dueWords = await reviewService.getDueWords(limit);
      set({ 
        dueWords, 
        currentWordIndex: 0,
        currentWord: dueWords.length > 0 ? dueWords[0] : null,
        reviewedCount: 0,
        correctCount: 0,
        wrongCount: 0,
        isLoading: false 
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '获取待复习单词失败', 
        isLoading: false 
      });
    }
  },

  nextWord: () => {
    const { dueWords, currentWordIndex } = get();
    const nextIndex = currentWordIndex + 1;
    
    if (nextIndex < dueWords.length) {
      set({ 
        currentWordIndex: nextIndex,
        currentWord: dueWords[nextIndex]
      });
    } else {
      set({ currentWord: null });
    }
  },

  submitReview: async (level: 1 | 2 | 3) => {
    const { currentWord, reviewedCount, correctCount, wrongCount } = get();
    if (!currentWord) return;

    // level: 1=没记住(错误), 2=有点印象(部分正确), 3=记住了(正确)
    const isCorrect = level === 3;
    const isPartial = level === 2;

    try {
      await reviewService.submitReview({
        wordId: currentWord.wordId,
        isCorrect,
        level // 传递给后端用于艾宾浩斯间隔计算
      });
      
      // 更新当前单词的复习状态
      const updatedWord = {
        ...currentWord,
        reviewCount: currentWord.reviewCount + 1,
        lastReviewedAt: new Date().toISOString()
      };
      
      set({ 
        reviewedCount: reviewedCount + 1,
        correctCount: isCorrect ? correctCount + 1 : correctCount,
        wrongCount: isCorrect ? wrongCount : wrongCount + 1,
        currentWord: updatedWord
      });
      
      // 自动进入下一个单词
      setTimeout(() => {
        get().nextWord();
      }, 300);
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '提交复习结果失败' 
      });
    }
  },

  resetReview: () => {
    set({
      dueWords: [],
      currentWordIndex: 0,
      currentWord: null,
      reviewedCount: 0,
      correctCount: 0,
      wrongCount: 0
    });
  },

  clearError: () => set({ error: null })
}));
