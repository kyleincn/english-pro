import { query, execute, transaction } from '../utils/db';

// 测验记录类型
export interface QuizRecord {
  id: number;
  user_id: number;
  wordset_id: number | null;
  mode: 'choice' | 'spelling';
  total_questions: number;
  correct_count: number;
  score: number;
  duration_seconds: number;
  created_at: Date;
}

// 测验详情类型
export interface QuizDetail {
  id: number;
  quiz_id: number;
  word_id: number;
  question_type: 'choice' | 'spelling';
  user_answer: string;
  correct_answer: string;
  is_correct: boolean;
}

// 创建测验记录
export const createQuizRecord = async (
  userId: number,
  data: {
    wordset_id?: number;
    mode: 'choice' | 'spelling';
    total_questions: number;
    correct_count: number;
    score: number;
    duration_seconds?: number;
  }
): Promise<number> => {
  const result = await execute(
    `INSERT INTO quiz_records 
     (user_id, wordset_id, mode, total_questions, correct_count, score, duration_seconds) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      data.wordset_id || null,
      data.mode,
      data.total_questions,
      data.correct_count,
      data.score,
      data.duration_seconds || 0
    ]
  );
  return result.insertId as number;
};

// 创建测验详情
export const createQuizDetails = async (
  quizId: number,
  details: Array<{
    word_id: number;
    question_type: 'choice' | 'spelling';
    user_answer: string;
    correct_answer: string;
    is_correct: boolean;
  }>
): Promise<void> => {
  if (details.length === 0) return;

  const values = details.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
  const params = details.flatMap(d => [
    quizId,
    d.word_id,
    d.question_type,
    d.user_answer,
    d.correct_answer,
    d.is_correct
  ]);

  await execute(
    `INSERT INTO quiz_details 
     (quiz_id, word_id, question_type, user_answer, correct_answer, is_correct) 
     VALUES ${values}`,
    params
  );
};

// 获取用户的测验历史
export const getUserQuizHistory = async (
  userId: number,
  limit: number = 10,
  offset: number = 0
): Promise<QuizRecord[]> => {
  return await query<QuizRecord>(
    `SELECT qr.*, ws.name as wordset_name 
     FROM quiz_records qr
     LEFT JOIN wordsets ws ON qr.wordset_id = ws.id
     WHERE qr.user_id = ?
     ORDER BY qr.created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );
};

// 获取测验详情（包含错误单词）
export const getQuizDetails = async (
  quizId: number,
  userId: number
): Promise<Array<QuizDetail & { word: string; definition: string }>> => {
  return await query(
    `SELECT qd.*, w.word, w.definition
     FROM quiz_details qd
     JOIN quiz_records qr ON qd.quiz_id = qr.id
     JOIN words w ON qd.word_id = w.id
     WHERE qd.quiz_id = ? AND qr.user_id = ?
     ORDER BY qd.id`,
    [quizId, userId]
  );
};

// 获取测验统计
export const getQuizStats = async (userId: number): Promise<{
  total_quizzes: number;
  total_questions: number;
  total_correct: number;
  average_score: number;
}> => {
  const result = await query<{
    total_quizzes: number;
    total_questions: number;
    total_correct: number;
    average_score: number;
  }>(
    `SELECT 
      COUNT(*) as total_quizzes,
      SUM(total_questions) as total_questions,
      SUM(correct_count) as total_correct,
      AVG(score) as average_score
     FROM quiz_records
     WHERE user_id = ?`,
    [userId]
  );
  return result[0] || {
    total_quizzes: 0,
    total_questions: 0,
    total_correct: 0,
    average_score: 0
  };
};

// 获取用户的易错词（答错次数最多的单词）
export const getWeakWords = async (
  userId: number,
  limit: number = 20
): Promise<Array<{
  word_id: number;
  word: string;
  definition: string;
  wrong_count: number;
}>> => {
  return await query(
    `SELECT 
      w.id as word_id,
      w.word,
      w.definition,
      COUNT(*) as wrong_count
     FROM quiz_details qd
     JOIN quiz_records qr ON qd.quiz_id = qr.id
     JOIN words w ON qd.word_id = w.id
     WHERE qr.user_id = ? AND qd.is_correct = false
     GROUP BY w.id, w.word, w.definition
     ORDER BY wrong_count DESC
     LIMIT ?`,
    [userId, limit]
  );
};
