import { query, execute } from '../utils/db';

// 学习记录状态
export type LearningStatus = 'new' | 'learning' | 'mastered';

// 学习记录类型定义
export interface LearningRecord {
  id: number;
  user_id: number;
  word_id: number;
  status: LearningStatus;
  mastery_level: number; // 0-5
  next_review: Date;
  review_count: number;
  correct_count: number;
  wrong_count: number;
  last_review: Date | null;
  created_at: Date;
  updated_at: Date;
}

// 创建或更新学习记录
export const createOrUpdate = async (userId: number, wordId: number, isCorrect: boolean): Promise<LearningRecord> => {
  const existing = await findByUserAndWord(userId, wordId);
  
  if (existing) {
    // 更新现有记录
    const newReviewCount = existing.review_count + 1;
    const newCorrectCount = existing.correct_count + (isCorrect ? 1 : 0);
    const newWrongCount = existing.wrong_count + (isCorrect ? 0 : 1);
    
    // 根据正确率调整掌握程度
    let newMasteryLevel = existing.mastery_level;
    if (isCorrect) {
      newMasteryLevel = Math.min(5, existing.mastery_level + 1);
    } else {
      newMasteryLevel = Math.max(0, existing.mastery_level - 1);
    }
    
    // 确定状态
    let newStatus: LearningStatus = existing.status;
    if (newMasteryLevel >= 4) {
      newStatus = 'mastered';
    } else if (newMasteryLevel >= 1) {
      newStatus = 'learning';
    }
    
    // 计算下次复习时间（基于艾宾浩斯遗忘曲线）
    const nextReview = calculateNextReview(newReviewCount, newMasteryLevel, isCorrect);
    
    await execute(
      `UPDATE learning_records 
       SET status = ?, mastery_level = ?, next_review = ?, review_count = ?, 
           correct_count = ?, wrong_count = ?, last_review = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [newStatus, newMasteryLevel, nextReview, newReviewCount, newCorrectCount, newWrongCount, existing.id]
    );
    
    const updated = await findById(existing.id);
    if (!updated) throw new Error('Failed to update learning record');
    return updated;
  } else {
    // 创建新记录
    const nextReview = calculateNextReview(1, isCorrect ? 1 : 0, isCorrect);
    const status: LearningStatus = isCorrect ? 'learning' : 'new';
    
    const result = await execute(
      `INSERT INTO learning_records 
       (user_id, word_id, status, mastery_level, next_review, review_count, correct_count, wrong_count, last_review)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, NOW())`,
      [userId, wordId, status, isCorrect ? 1 : 0, nextReview, isCorrect ? 1 : 0, isCorrect ? 0 : 1]
    );
    
    const created = await findById(result.insertId);
    if (!created) throw new Error('Failed to create learning record');
    return created;
  }
};

// 根据ID查找学习记录
export const findById = async (id: number): Promise<LearningRecord | null> => {
  const records = await query<LearningRecord>('SELECT * FROM learning_records WHERE id = ?', [id]);
  return records.length > 0 ? records[0] : null;
};

// 根据用户和单词查找学习记录
export const findByUserAndWord = async (userId: number, wordId: number): Promise<LearningRecord | null> => {
  const records = await query<LearningRecord>(
    'SELECT * FROM learning_records WHERE user_id = ? AND word_id = ?',
    [userId, wordId]
  );
  return records.length > 0 ? records[0] : null;
};

// 获取用户所有学习记录
export const getByUserId = async (userId: number): Promise<LearningRecord[]> => {
  return await query<LearningRecord>(
    'SELECT * FROM learning_records WHERE user_id = ? ORDER BY updated_at DESC',
    [userId]
  );
};

// 获取用户待复习的单词
export const getDueWords = async (userId: number, limit: number = 50): Promise<LearningRecord[]> => {
  return await query<LearningRecord>(
    'SELECT * FROM learning_records WHERE user_id = ? AND next_review <= NOW() ORDER BY next_review LIMIT ?',
    [userId, limit]
  );
};

// 获取用户待复习数量
export const getDueCount = async (userId: number): Promise<number> => {
  const result = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_records WHERE user_id = ? AND next_review <= NOW()',
    [userId]
  );
  return result[0]?.count || 0;
};

// 获取用户学习统计
export const getUserStats = async (userId: number): Promise<{
  totalWords: number;
  newWords: number;
  learningWords: number;
  masteredWords: number;
  dueWords: number;
}> => {
  const totalResult = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_records WHERE user_id = ?',
    [userId]
  );
  
  const newResult = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_records WHERE user_id = ? AND status = "new"',
    [userId]
  );
  
  const learningResult = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_records WHERE user_id = ? AND status = "learning"',
    [userId]
  );
  
  const masteredResult = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_records WHERE user_id = ? AND status = "mastered"',
    [userId]
  );
  
  const dueResult = await query<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_records WHERE user_id = ? AND next_review <= NOW()',
    [userId]
  );
  
  return {
    totalWords: totalResult[0]?.count || 0,
    newWords: newResult[0]?.count || 0,
    learningWords: learningResult[0]?.count || 0,
    masteredWords: masteredResult[0]?.count || 0,
    dueWords: dueResult[0]?.count || 0
  };
};

// 获取今日学习记录
export const getTodayRecords = async (userId: number): Promise<LearningRecord[]> => {
  return await query<LearningRecord>(
    'SELECT * FROM learning_records WHERE user_id = ? AND DATE(updated_at) = CURDATE()',
    [userId]
  );
};

// 获取学习日历数据
export const getStudyCalendar = async (userId: number, year: number, month: number): Promise<{ date: string; count: number }[]> => {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = month === 12 
    ? `${year + 1}-01-01` 
    : `${year}-${String(month + 1).padStart(2, '0')}-01`;
  
  return await query<{ date: string; count: number }>(
    `SELECT DATE(updated_at) as date, COUNT(*) as count 
     FROM learning_records 
     WHERE user_id = ? AND updated_at >= ? AND updated_at < ?
     GROUP BY DATE(updated_at)
     ORDER BY date`,
    [userId, startDate, endDate]
  );
};

// 计算下次复习时间（艾宾浩斯遗忘曲线）
const calculateNextReview = (reviewCount: number, masteryLevel: number, isCorrect: boolean): Date => {
  const now = new Date();
  const intervals = [
    20 * 60 * 1000,        // 20分钟
    24 * 60 * 60 * 1000,   // 1天
    3 * 24 * 60 * 60 * 1000,  // 3天
    7 * 24 * 60 * 60 * 1000,  // 7天
    14 * 24 * 60 * 60 * 1000, // 14天
    30 * 24 * 60 * 60 * 1000  // 30天
  ];
  
  // 根据掌握程度调整间隔
  let intervalIndex = Math.min(reviewCount - 1, intervals.length - 1);
  
  // 如果答错了，缩短间隔
  if (!isCorrect) {
    intervalIndex = Math.max(0, intervalIndex - 2);
  }
  
  // 高掌握程度延长间隔
  if (masteryLevel >= 4) {
    intervalIndex = Math.min(intervals.length - 1, intervalIndex + 1);
  }
  
  const interval = intervals[intervalIndex];
  return new Date(now.getTime() + interval);
};
