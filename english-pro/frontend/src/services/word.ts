import { get, post } from '../utils/api';
import type { Wordset, Word, PaginatedResponse } from '../types';

// 获取所有词库
export const getWordsets = async (): Promise<Wordset[]> => {
  return get<Wordset[]>('/words/wordsets');
};

// 获取词库详情
export const getWordsetDetail = async (id: number): Promise<Wordset> => {
  return get<Wordset>(`/words/wordsets/${id}`);
};

// 获取词库单词列表
export const getWords = async (
  wordsetId: number,
  page: number = 1,
  limit: number = 20
): Promise<PaginatedResponse<Word>> => {
  return get<PaginatedResponse<Word>>(`/words/wordsets/${wordsetId}/words`, {
    page,
    limit
  });
};

// 获取单词详情
export const getWordDetail = async (id: number): Promise<Word> => {
  return get<Word>(`/words/${id}`);
};

// 搜索单词
export const searchWords = async (keyword: string): Promise<Word[]> => {
  return get<Word[]>('/words/search', { q: keyword });
};

// 获取今日学习单词
export const getTodayWords = async (wordsetId: number, count: number = 20): Promise<Word[]> => {
  return get<Word[]>('/learning/today', { wordsetId, count });
};

// 提交学习结果
export const submitLearning = async (data: {
  wordId: number;
  isCorrect: boolean;
}): Promise<{
  message: string;
  record: {
    id: number;
    status: string;
    mastery_level: number;
    next_review: string;
    review_count: number;
  };
}> => {
  return post('/learning/submit', data);
};
