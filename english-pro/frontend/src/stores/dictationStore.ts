import { create } from 'zustand';
import * as dictationApi from '../services/dictation';
import type { DictationQuestion, DictationResult } from '../types';

interface DictationState {
  // 状态
  questions: DictationQuestion[];
  currentQuestionIndex: number;
  currentQuestion: DictationQuestion | null;
  userAnswer: string;
  answers: Array<{
    word_id: number;
    user_answer: string;
  }>;
  hasAnswered: boolean;
  isCorrect: boolean | null;
  isLoading: boolean;
  error: string | null;
  isComplete: boolean;
  result: DictationResult | null;
  startTime: number | null;
  
  // 提示系统
  hintLevel: number; // 0: 无提示, 1: 首字母, 2: 音节数, 3: 完整提示
  
  // 方法
  fetchQuestions: (wordsetId?: number, count?: number) => Promise<void>;
  setUserAnswer: (answer: string) => void;
  submitAnswer: () => Promise<void>;
  nextQuestion: () => void;
  showHint: () => void;
  resetDictation: () => void;
}

export const useDictationStore = create<DictationState>((set, get) => ({
  // 初始状态
  questions: [],
  currentQuestionIndex: 0,
  currentQuestion: null,
  userAnswer: '',
  answers: [],
  hasAnswered: false,
  isCorrect: null,
  isLoading: false,
  error: null,
  isComplete: false,
  result: null,
  startTime: null,
  hintLevel: 0,

  // 获取题目
  fetchQuestions: async (wordsetId?: number, count: number = 10) => {
    set({ isLoading: true, error: null });
    try {
      const data = await dictationApi.getDictationQuestions(wordsetId, count);
      set({
        questions: data.questions,
        currentQuestionIndex: 0,
        currentQuestion: data.questions[0] || null,
        answers: [],
        hasAnswered: false,
        isCorrect: null,
        userAnswer: '',
        isComplete: false,
        result: null,
        startTime: Date.now(),
        hintLevel: 0
      });
    } catch (err: any) {
      set({ error: err.message || 'Failed to fetch questions' });
    } finally {
      set({ isLoading: false });
    }
  },

  // 设置用户答案
  setUserAnswer: (answer: string) => {
    set({ userAnswer: answer });
  },

  // 提交答案
  submitAnswer: async () => {
    const { currentQuestion, userAnswer, answers, currentQuestionIndex, questions, startTime } = get();
    
    if (!currentQuestion || !userAnswer.trim()) return;

    const isCorrect = userAnswer.toLowerCase().trim() === currentQuestion.correct_answer.toLowerCase().trim();
    
    const newAnswers = [...answers, {
      word_id: currentQuestion.word_id,
      user_answer: userAnswer.trim()
    }];

    set({
      hasAnswered: true,
      isCorrect,
      answers: newAnswers
    });

    // 如果是最后一题，提交结果
    if (currentQuestionIndex >= questions.length - 1) {
      const durationSeconds = startTime ? Math.floor((Date.now() - startTime) / 1000) : undefined;
      
      try {
        const result = await dictationApi.submitDictation(newAnswers, durationSeconds);
        set({
          isComplete: true,
          result
        });
      } catch (err: any) {
        set({ error: err.message || 'Failed to submit dictation' });
      }
    }
  },

  // 下一题
  nextQuestion: () => {
    const { currentQuestionIndex, questions } = get();
    const nextIndex = currentQuestionIndex + 1;
    
    if (nextIndex < questions.length) {
      set({
        currentQuestionIndex: nextIndex,
        currentQuestion: questions[nextIndex],
        userAnswer: '',
        hasAnswered: false,
        isCorrect: null,
        hintLevel: 0
      });
    }
  },

  // 显示提示
  showHint: () => {
    const { hintLevel } = get();
    if (hintLevel < 3) {
      set({ hintLevel: hintLevel + 1 });
    }
  },

  // 重置听写
  resetDictation: () => {
    set({
      questions: [],
      currentQuestionIndex: 0,
      currentQuestion: null,
      userAnswer: '',
      answers: [],
      hasAnswered: false,
      isCorrect: null,
      isLoading: false,
      error: null,
      isComplete: false,
      result: null,
      startTime: null,
      hintLevel: 0
    });
  }
}));
