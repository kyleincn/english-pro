import { query, execute } from '../utils/db';

// 单词类型定义
export interface Word {
  id: number;
  word: string;
  phonetic?: string;
  audio_url?: string;
  definition: string;
  part_of_speech?: string;
  root?: string;
  prefix?: string;
  suffix?: string;
  example?: string;
  example_translation?: string;
  wordset_id: number;
  difficulty: 'easy' | 'medium' | 'hard';
  created_at: Date;
}

export interface Wordset {
  id: number;
  name: string;
  description?: string;
  word_count: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category?: string;
  created_at: Date;
}

// 获取所有词库
export const getAllWordsets = async (): Promise<Wordset[]> => {
  return await query<Wordset>('SELECT * FROM wordsets ORDER BY id');
};

// 根据ID获取词库
export const getWordsetById = async (id: number): Promise<Wordset | null> => {
  const wordsets = await query<Wordset>('SELECT * FROM wordsets WHERE id = ?', [id]);
  return wordsets.length > 0 ? wordsets[0] : null;
};

// 根据ID获取单词
export const findById = async (id: number): Promise<Word | null> => {
  const words = await query<Word>('SELECT * FROM words WHERE id = ?', [id]);
  return words.length > 0 ? words[0] : null;
};

// 获取词库中的单词列表
export const getWordsByWordset = async (wordsetId: number, limit?: number, offset?: number): Promise<Word[]> => {
  let sql = 'SELECT * FROM words WHERE wordset_id = ? ORDER BY id';
  const params: any[] = [wordsetId];
  
  if (limit !== undefined) {
    sql += ' LIMIT ?';
    params.push(limit);
    
    if (offset !== undefined) {
      sql += ' OFFSET ?';
      params.push(offset);
    }
  }
  
  return await query<Word>(sql, params);
};

// 获取词库单词数量
export const getWordsetCount = async (wordsetId: number): Promise<number> => {
  const result = await query<{ count: number }>('SELECT COUNT(*) as count FROM words WHERE wordset_id = ?', [wordsetId]);
  return result[0]?.count || 0;
};

// 搜索单词
export const searchWords = async (keyword: string, limit: number = 20): Promise<Word[]> => {
  return await query<Word>(
    'SELECT * FROM words WHERE word LIKE ? OR definition LIKE ? LIMIT ?',
    [`%${keyword}%`, `%${keyword}%`, limit]
  );
};

// 获取随机单词（用于学习）
export const getRandomWords = async (wordsetId: number, limit: number = 10, excludeIds: number[] = []): Promise<Word[]> => {
  let sql = 'SELECT * FROM words WHERE wordset_id = ?';
  const params: any[] = [wordsetId];
  
  if (excludeIds.length > 0) {
    sql += ` AND id NOT IN (${excludeIds.map(() => '?').join(',')})`;
    params.push(...excludeIds);
  }
  
  sql += ' ORDER BY RAND() LIMIT ?';
  params.push(limit);
  
  return await query<Word>(sql, params);
};

// 获取指定ID列表的单词
export const getWordsByIds = async (ids: number[]): Promise<Word[]> => {
  if (ids.length === 0) return [];
  
  const placeholders = ids.map(() => '?').join(',');
  return await query<Word>(`SELECT * FROM words WHERE id IN (${placeholders})`, ids);
};
