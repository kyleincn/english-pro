import { create } from 'zustand';
import type { QuizQuestion, ChoiceQuestion, SpellingQuestion, QuizResult } from '../types';
import * as quizService from '../services/quiz';

interface QuizState {
  // 测验配置
  mode: 'choice' | 'spelling' | null;
  wordsetId: number | null;
  questionCount: number;
  
  // 题目数据
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  
  // 答题状态
  answers: Array<{
    word_id: number;
    user_answer: string;
    correct_answer: string;
  }>;
  
  // 测验结果
  result: QuizResult | null;
  
  // 状态
  isLoading: boolean;
  error: string | null;
  quizStarted: boolean;
  quizFinished: boolean;
  startTime: number | null;
  
  // Actions
  startQuiz: (mode: 'choice' | 'spelling', wordsetId?: number, count?: number) => Promise<void>;
  answerQuestion: (answer: string) => void;
  nextQuestion: () => void;
  submitQuiz: () => Promise<void>;
  resetQuiz: () => void;
  clearError: () => void;
  
  // Getters
  currentQuestion: QuizQuestion | null;
  progress: number;
  isLastQuestion: boolean;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  mode: null,
  wordsetId: null,
  questionCount: 10,
  questions: [],
  currentQuestionIndex: 0,
  answers: [],
  result: null,
  isLoading: false,
  error: null,
  quizStarted: false,
  quizFinished: false,
  startTime: null,

  startQuiz: async (mode, wordsetId, count = 10) => {
    set({ isLoading: true, error: null });
    try {
      const response = await quizService.getQuizQuestions(wordsetId, mode, count);
      set({
        mode,
        wordsetId: wordsetId || null,
        questionCount: response.total,
        questions: response.questions,
        currentQuestionIndex: 0,
        answers: [],
        result: null,
        quizStarted: true,
        quizFinished: false,
        startTime: Date.now(),
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || '获取测验题目失败',
        isLoading: false
      });
    }
  },

  answerQuestion: (answer: string) => {
    const { questions, currentQuestionIndex, answers } = get();
    const currentQuestion = questions[currentQuestionIndex];
    
    if (!currentQuestion) return;

    const correctAnswer = 'correct_answer' in currentQuestion 
      ? (currentQuestion as ChoiceQuestion | SpellingQuestion).correct_answer 
      : '';

    const newAnswer = {
      word_id: currentQuestion.word_id,
      user_answer: answer,
      correct_answer: correctAnswer
    };

    set({
      answers: [...answers, newAnswer]
    });
  },

  nextQuestion: () => {
    const { currentQuestionIndex, questions } = get();
    if (currentQuestionIndex < questions.length - 1) {
      set({ currentQuestionIndex: currentQuestionIndex + 1 });
    }
  },

  submitQuiz: async () => {
    const { mode, wordsetId, answers, startTime } = get();
    if (!mode || answers.length === 0) return;

    set({ isLoading: true, error: null });
    try {
      const durationSeconds = startTime ? Math.round((Date.now() - startTime) / 1000) : undefined;
      
      const result = await quizService.submitQuiz({
        wordset_id: wordsetId || undefined,
        mode,
        answers,
        duration_seconds: durationSeconds
      });

      set({
        result,
        quizFinished: true,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || '提交测验失败',
        isLoading: false
      });
    }
  },

  resetQuiz: () => {
    set({
      mode: null,
      wordsetId: null,
      questionCount: 10,
      questions: [],
      currentQuestionIndex: 0,
      answers: [],
      result: null,
      quizStarted: false,
      quizFinished: false,
      startTime: null,
      isLoading: false,
      error: null
    });
  },

  clearError: () => set({ error: null }),

  get currentQuestion() {
    const { questions, currentQuestionIndex } = get();
    return questions[currentQuestionIndex] || null;
  },

  get progress() {
    const { questions, currentQuestionIndex } = get();
    if (questions.length === 0) return 0;
    return Math.round(((currentQuestionIndex + 1) / questions.length) * 100);
  },

  get isLastQuestion() {
    const { questions, currentQuestionIndex } = get();
    return currentQuestionIndex === questions.length - 1;
  }
}));
