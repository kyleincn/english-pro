import { get, post } from '../utils/api';
import type { ReviewOverview, LearningRecordWithWord } from '../types';

// 获取复习概览
export const getReviewOverview = async (): Promise<ReviewOverview> => {
  return get<ReviewOverview>('/review/overview');
};

// 获取待复习单词
export const getDueWords = async (limit?: number): Promise<LearningRecordWithWord[]> => {
  return get<LearningRecordWithWord[]>('/review/due', { limit });
};

// 提交复习结果
export const submitReview = async (data: {
  wordId: number;
  isCorrect: boolean;
  level?: 1 | 2 | 3; // 艾宾浩斯反馈等级
}): Promise<{
  message: string;
  result: {
    wordId: number;
    isCorrect: boolean;
    status: string;
    masteryLevel: number;
    nextReview: string;
    reviewCount: number;
  };
}> => {
  return post('/review/submit', data);
};

// 批量提交复习结果
export const submitBatchReview = async (data: {
  results: { wordId: number; isCorrect: boolean }[];
}): Promise<{
  message: string;
  processed: number;
  results: {
    wordId: number;
    isCorrect: boolean;
    status: string;
    masteryLevel: number;
  }[];
}> => {
  return post('/review/batch-submit', data);
};
