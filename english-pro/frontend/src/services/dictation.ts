import api from '../utils/api';
import type { DictationQuestion, DictationResult } from '../types';

// 获取听写题目
export const getDictationQuestions = async (wordsetId?: number, count: number = 10) => {
  const params = new URLSearchParams();
  if (wordsetId) params.append('wordsetId', wordsetId.toString());
  params.append('count', count.toString());
  
  const response = await api.get(`/dictation/questions?${params.toString()}`);
  return response.data as { total: number; questions: DictationQuestion[] };
};

// 提交听写结果
export const submitDictation = async (answers: Array<{
  word_id: number;
  user_answer: string;
}>, duration_seconds?: number) => {
  const response = await api.post('/dictation/submit', {
    answers,
    duration_seconds
  });
  return response.data as DictationResult;
};

// 获取听写历史
export const getDictationHistory = async () => {
  const response = await api.get('/dictation/history');
  return response.data;
};

// 获取听写统计
export const getDictationStats = async () => {
  const response = await api.get('/dictation/stats');
  return response.data;
};
