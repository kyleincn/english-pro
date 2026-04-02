import { query, execute } from '../utils/db';

// 生词本条目类型
export interface VocabularyBookItem {
  id: number;
  user_id: number;
  word_id: number;
  note: string | null;
  created_at: Date;
  word?: string;
  phonetic?: string;
  definition?: string;
  part_of_speech?: string;
}

// 添加单词到生词本
export const addToVocabularyBook = async (
  userId: number,
  wordId: number,
  note?: string
): Promise<boolean> => {
  try {
    await execute(
      `INSERT INTO vocabulary_books (user_id, word_id, note) 
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE note = VALUES(note)`,
      [userId, wordId, note || null]
    );
    return true;
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return false; // 已存在
    }
    throw error;
  }
};

// 从生词本移除单词
export const removeFromVocabularyBook = async (
  userId: number,
  wordId: number
): Promise<boolean> => {
  const result = await execute(
    `DELETE FROM vocabulary_books WHERE user_id = ? AND word_id = ?`,
    [userId, wordId]
  );
  return result.affectedRows > 0;
};

// 获取用户的生词本列表
export const getVocabularyBook = async (
  userId: number,
  limit: number = 50,
  offset: number = 0
): Promise<VocabularyBookItem[]> => {
  return await query<VocabularyBookItem>(
    `SELECT 
      vb.id,
      vb.user_id,
      vb.word_id,
      vb.note,
      vb.created_at,
      w.word,
      w.phonetic,
      w.definition,
      w.part_of_speech
     FROM vocabulary_books vb
     JOIN words w ON vb.word_id = w.id
     WHERE vb.user_id = ?
     ORDER BY vb.created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );
};

// 检查单词是否在生词本中
export const isInVocabularyBook = async (
  userId: number,
  wordId: number
): Promise<boolean> => {
  const result = await query<{ count: number }>(
    `SELECT COUNT(*) as count FROM vocabulary_books WHERE user_id = ? AND word_id = ?`,
    [userId, wordId]
  );
  return result[0]?.count > 0;
};

// 获取生词本数量
export const getVocabularyBookCount = async (userId: number): Promise<number> => {
  const result = await query<{ count: number }>(
    `SELECT COUNT(*) as count FROM vocabulary_books WHERE user_id = ?`,
    [userId]
  );
  return result[0]?.count || 0;
};

// 更新生词本笔记
export const updateNote = async (
  userId: number,
  wordId: number,
  note: string
): Promise<boolean> => {
  const result = await execute(
    `UPDATE vocabulary_books SET note = ? WHERE user_id = ? AND word_id = ?`,
    [note, userId, wordId]
  );
  return result.affectedRows > 0;
};
