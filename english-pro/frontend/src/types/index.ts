// 用户类型
export interface User {
  id: number;
  email: string;
  username: string;
  avatar_url?: string;
  total_words: number;
  streak_days: number;
  last_study_date?: string;
  created_at: string;
}

// 登录/注册响应
export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

// 词库类型
export interface Wordset {
  id: number;
  name: string;
  description?: string;
  word_count: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category?: string;
  created_at: string;
}

// 单词类型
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
  created_at: string;
}

// 学习记录类型
export type LearningStatus = 'new' | 'learning' | 'mastered';

export interface LearningRecord {
  id: number;
  user_id: number;
  word_id: number;
  status: LearningStatus;
  mastery_level: number;
  next_review: string;
  review_count: number;
  correct_count: number;
  wrong_count: number;
  last_review: string | null;
  created_at: string;
  updated_at: string;
}

// 带单词信息的学习记录
export interface LearningRecordWithWord {
  recordId: number;
  wordId: number;
  word?: string;
  phonetic?: string;
  definition?: string;
  partOfSpeech?: string;
  example?: string;
  exampleTranslation?: string;
  root?: string;
  prefix?: string;
  suffix?: string;
  status: LearningStatus;
  masteryLevel: number;
  reviewCount: number;
  lastReview: string | null;
  lastReviewedAt?: string; // 上次复习时间
}

// 学习统计
export interface UserStats {
  user: {
    id: number;
    username: string;
    avatar_url?: string;
    streak_days: number;
    total_words: number;
  };
  words: {
    totalWords: number;
    newWords: number;
    learningWords: number;
    masteredWords: number;
    dueWords: number;
  };
  today: {
    studied: number;
    reviewed: number;
  };
}

// 复习概览
export interface ReviewOverview {
  dueCount: number;
  plan: {
    immediate: number;
    today: number;
    tomorrow: number;
    thisWeek: number;
  };
  todayStats: {
    reviewed: number;
    correct: number;
    wrong: number;
    accuracy: number;
  };
}

// 日历数据
export interface CalendarData {
  year: number;
  month: number;
  data: {
    date: string;
    count: number;
  }[];
}

// API响应类型
export interface ApiResponse<T> {
  message?: string;
  data?: T;
  [key: string]: any;
}

// 分页响应
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// 测验题目类型
export interface ChoiceQuestion {
  word_id: number;
  word: string;
  phonetic: string;
  correct_answer: string;
  options: string[];
}

export interface SpellingQuestion {
  word_id: number;
  definition: string;
  part_of_speech: string;
  correct_answer: string;
}

export type QuizQuestion = ChoiceQuestion | SpellingQuestion;

// 测验结果
export interface QuizResult {
  message: string;
  quiz_id: number;
  summary: {
    total: number;
    correct: number;
    wrong: number;
    score: number;
    duration_seconds?: number;
  };
  wrong_words: Array<{
    word_id: number;
    word: string;
    definition: string;
    your_answer: string;
    correct_answer: string;
  }>;
}

// 测验历史
export interface QuizHistory {
  id: number;
  mode: 'choice' | 'spelling';
  total_questions: number;
  correct_count: number;
  score: number;
  duration_seconds: number;
  created_at: string;
}

// 测验统计
export interface QuizStats {
  stats: {
    total_quizzes: number;
    total_questions: number;
    total_correct: number;
    average_score: number;
    overall_accuracy: number;
  };
  weak_words: Array<{
    word_id: number;
    word: string;
    definition: string;
    wrong_count: number;
  }>;
}

// 生词本条目
export interface VocabularyBookItem {
  id: number;
  word_id: number;
  word: string;
  phonetic?: string;
  definition: string;
  part_of_speech?: string;
  note?: string;
  created_at: string;
}

// 听写题目
export interface DictationQuestion {
  word_id: number;
  definition: string;
  part_of_speech: string;
  phonetic?: string;
  correct_answer: string;
}

// 听写结果
export interface DictationResult {
  message: string;
  summary: {
    total: number;
    correct: number;
    wrong: number;
    score: number;
    duration_seconds?: number;
  };
  wrong_words: Array<{
    word_id: number;
    word: string;
    definition: string;
    your_answer: string;
    correct_answer: string;
  }>;
  review_schedule: Array<{
    label: string;
    time: string;
  }>;
}
