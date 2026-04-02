import { get, post } from '../utils/api';
import type { QuizQuestion, QuizResult, QuizHistory, QuizStats } from '../types';

// 获取测验题目
export const getQuizQuestions = async (
  wordsetId?: number,
  mode: 'choice' | 'spelling' = 'choice',
  count: number = 10
): Promise<{ mode: string; total: number; questions: QuizQuestion[] }> => {
  return get('/quiz/questions', {
    wordsetId,
    mode,
    count
  });
};

// 提交测验结果
export const submitQuiz = async (data: {
  wordset_id?: number;
  mode: 'choice' | 'spelling';
  answers: Array<{
    word_id: number;
    user_answer: string;
    correct_answer: string;
  }>;
  duration_seconds?: number;
}): Promise<QuizResult> => {
  return post('/quiz/submit', data);
};

// 获取测验历史
export const getQuizHistory = async (
  limit: number = 10,
  offset: number = 0
): Promise<{ total: number; history: QuizHistory[] }> => {
  return get('/quiz/history', { limit, offset });
};

// 获取测验统计
export const getQuizStats = async (): Promise<QuizStats> => {
  return get('/quiz/stats');
};

// 获取测验报告详情
export const getQuizReport = async (quizId: number): Promise<{
  quiz_id: number;
  total: number;
  correct: number;
  wrong: number;
  score: number;
  wrong_words: Array<{
    word_id: number;
    word: string;
    definition: string;
    your_answer: string;
    correct_answer: string;
  }>;
}> => {
  return get(`/quiz/report/${quizId}`);
};
