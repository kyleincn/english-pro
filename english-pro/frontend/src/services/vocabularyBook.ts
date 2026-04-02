import { get, post, del } from '../utils/api';
import type { VocabularyBookItem } from '../types';

// 获取生词本列表
export const getVocabularyBook = async (
  limit: number = 50,
  offset: number = 0
): Promise<{ total: number; items: VocabularyBookItem[] }> => {
  return get('/vocabulary-book', { limit, offset });
};

// 添加单词到生词本
export const addToVocabularyBook = async (
  wordId: number,
  note?: string
): Promise<{ message: string }> => {
  return post('/vocabulary-book', { word_id: wordId, note });
};

// 从生词本移除单词
export const removeFromVocabularyBook = async (
  wordId: number
): Promise<{ message: string }> => {
  return del(`/vocabulary-book/${wordId}`);
};

// 检查单词是否在生词本中
export const checkWordInVocabularyBook = async (
  wordId: number
): Promise<{ is_in_vocabulary_book: boolean }> => {
  return get(`/vocabulary-book/check/${wordId}`);
};
