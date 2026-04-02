import express from 'express';
import cors from 'cors';
import { randomUUID } from 'crypto';

// 创建Mock服务器
const app = express();
app.use(cors());
app.use(express.json());

// 模拟用户数据
const mockUsers = new Map();
const mockTokens = new Map();

// 预置演示用户
mockUsers.set('demo-user-001', {
  id: 'demo-user-001',
  email: 'demo@englishpro.com',
  username: '演示用户',
  password: 'demo123',
  level: 5,
  experience: 1250,
  wordsLearned: 156
});

// Mock JWT验证中间件
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const userId = mockTokens.get(token);
    if (userId) {
      req.userId = userId;
      return next();
    }
  }
  return res.status(401).json({ message: '未授权，请先登录' });
};

// ============ 认证接口 ============

// 注册
app.post('/api/auth/register', (req, res) => {
  const { email, password, username } = req.body;
  
  // 检查邮箱是否已存在
  for (const user of mockUsers.values()) {
    if (user.email === email) {
      return res.status(400).json({ message: '该邮箱已被注册' });
    }
  }
  
  const userId = randomUUID();
  const token = randomUUID();
  
  const newUser = {
    id: userId,
    email,
    username,
    password, // Mock不加密
    level: 1,
    experience: 0,
    wordsLearned: 0,
    createdAt: new Date().toISOString()
  };
  
  mockUsers.set(userId, newUser);
  mockTokens.set(token, userId);
  
  res.json({
    user: {
      id: userId,
      email,
      username,
      level: 1,
      experience: 0,
      wordsLearned: 0
    },
    token
  });
});

// 登录
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  for (const user of mockUsers.values()) {
    if (user.email === email && user.password === password) {
      const token = randomUUID();
      mockTokens.set(token, user.id);
      
      return res.json({
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          level: user.level,
          experience: user.experience,
          wordsLearned: user.wordsLearned
        },
        token
      });
    }
  }
  
  // 默认演示账号
  if (email === 'demo@englishpro.com' && password === 'demo123') {
    const demoUserId = 'demo-user-001';
    const token = 'demo-token-001';
    mockTokens.set(token, demoUserId);
    
    return res.json({
      user: {
        id: demoUserId,
        email: 'demo@englishpro.com',
        username: '演示用户',
        level: 5,
        experience: 1250,
        wordsLearned: 156
      },
      token: 'demo-token-001'
    });
  }
  
  res.status(401).json({ message: '邮箱或密码错误' });
});

// 获取当前用户
app.get('/api/auth/me', authMiddleware, (req, res) => {
  const user = mockUsers.get(req.userId);
  if (user) {
    return res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      level: user.level,
      experience: user.experience,
      wordsLearned: user.wordsLearned
    });
  }
  res.status(404).json({ message: '用户不存在' });
});

// ============ 用户统计接口 ============

app.get('/api/users/stats', authMiddleware, (req, res) => {
  res.json({
    totalWordsLearned: 156,
    totalReviews: 423,
    currentStreak: 7,
    longestStreak: 14,
    todayWords: 12,
    todayReviews: 8,
    accuracy: 87.5,
    weeklyData: [
      { day: '周一', words: 15, reviews: 20 },
      { day: '周二', words: 12, reviews: 18 },
      { day: '周三', words: 18, reviews: 25 },
      { day: '周四', words: 10, reviews: 15 },
      { day: '周五', words: 14, reviews: 22 },
      { day: '周六', words: 20, reviews: 30 },
      { day: '周日', words: 12, reviews: 18 }
    ]
  });
});

app.get('/api/users/calendar', authMiddleware, (req, res) => {
  const today = new Date();
  const calendar = [];
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    calendar.push({
      date: date.toISOString().split('T')[0],
      wordsLearned: Math.floor(Math.random() * 20) + 5,
      reviewsDone: Math.floor(Math.random() * 30) + 10
    });
  }
  
  res.json(calendar);
});

app.put('/api/users/profile', authMiddleware, (req, res) => {
  const user = mockUsers.get(req.userId);
  if (user) {
    if (req.body.username) user.username = req.body.username;
    res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      level: user.level,
      experience: user.experience,
      wordsLearned: user.wordsLearned
    });
  } else {
    res.json({ id: req.userId, username: '演示用户', level: 5, experience: 1250, wordsLearned: 156 });
  }
});

// ============ 词库接口 ============

app.get('/api/words/wordsets', (req, res) => {
  res.json([
    { id: 1, name: 'CET-4核心词汇', description: '大学英语四级核心词汇', wordCount: 2500, icon: '📚', color: '#4F46E5' },
    { id: 2, name: 'CET-6核心词汇', description: '大学英语六级核心词汇', wordCount: 2200, icon: '📖', color: '#7C3AED' },
    { id: 3, name: '雅思高频词汇', description: '雅思考试高频词汇', wordCount: 3000, icon: '🎯', color: '#059669' },
    { id: 4, name: '托福核心词汇', description: '托福考试核心词汇', wordCount: 2800, icon: '✈️', color: '#DC2626' },
    { id: 5, name: '职场商务英语', description: '商务场景常用词汇', wordCount: 1500, icon: '💼', color: '#EA580C' }
  ]);
});

app.get('/api/words/wordsets/:id', (req, res) => {
  const wordsetMap = {
    '1': { id: 1, name: 'CET-4核心词汇', description: '大学英语四级核心词汇', wordCount: 2500, icon: '📚', color: '#4F46E5' },
    '2': { id: 2, name: 'CET-6核心词汇', description: '大学英语六级核心词汇', wordCount: 2200, icon: '📖', color: '#7C3AED' },
    '3': { id: 3, name: '雅思高频词汇', description: '雅思考试高频词汇', wordCount: 3000, icon: '🎯', color: '#059669' },
    '4': { id: 4, name: '托福核心词汇', description: '托福考试核心词汇', wordCount: 2800, icon: '✈️', color: '#DC2626' },
    '5': { id: 5, name: '职场商务英语', description: '商务场景常用词汇', wordCount: 1500, icon: '💼', color: '#EA580C' }
  };
  
  const wordset = wordsetMap[req.params.id] || wordsetMap['1'];
  res.json(wordset);
});

app.get('/api/words/wordsets/:wordsetId/words', (req, res) => {
  const mockWords = [
    { id: 1, word: 'abandon', phonetic: '/əˈbændən/', meaning: '放弃，抛弃', partOfSpeech: 'v.', example: 'They had to abandon their car in the snow.', roots: ['a- (not)', 'bandon (to forbid)'], prefix: 'ab-', suffix: '-andon' },
    { id: 2, word: 'ability', phonetic: '/əˈbɪləti/', meaning: '能力，才能', partOfSpeech: 'n.', example: 'She has the ability to learn languages quickly.', roots: ['able (capable)', '-ity (state of)'] },
    { id: 3, word: 'aboard', phonetic: '/əˈbɔːrd/', meaning: '在船(飞机、火车)上', partOfSpeech: 'prep.', example: 'Welcome aboard!', roots: ['a- (on)', 'board (board)'] },
    { id: 4, word: 'absent', phonetic: '/ˈæbsənt/', meaning: '缺席的，不在的', partOfSpeech: 'adj.', example: 'He was absent from school today.', roots: ['ab- (away)', 'sent (to be)'] },
    { id: 5, word: 'absolute', phonetic: '/ˈæbsəluːt/', meaning: '绝对的，完全的', partOfSpeech: 'adj.', example: 'I have absolute confidence in you.', roots: ['ab- (away)', 'solut (loosen)', 'e-'] }
  ];
  
  res.json(mockWords);
});

app.get('/api/words/search', (req, res) => {
  const q = (req.query.q || '').toLowerCase();
  if (!q) return res.json([]);
  
  const mockWords = [
    { id: 1, word: 'abandon', phonetic: '/əˈbændən/', meaning: '放弃，抛弃' },
    { id: 2, word: 'ability', phonetic: '/əˈbɪləti/', meaning: '能力，才能' },
    { id: 3, word: 'about', phonetic: '/əˈbaʊt/', meaning: '关于，大约' },
    { id: 4, word: 'above', phonetic: '/əˈbʌv/', meaning: '在...上面' },
    { id: 5, word: 'abroad', phonetic: '/əˈbrɔːd/', meaning: '在国外' }
  ];
  
  const results = mockWords.filter(w => w.word.includes(q));
  res.json(results);
});

// ============ 学习接口 ============

app.get('/api/learning/today', authMiddleware, (req, res) => {
  res.json({
    words: [
      { id: 1, word: 'abandon', phonetic: '/əˈbændən/', meaning: '放弃，抛弃', mastery: 0 },
      { id: 2, word: 'ability', phonetic: '/əˈbɪləti/', meaning: '能力，才能', mastery: 0 },
      { id: 3, word: 'aboard', phonetic: '/əˈbɔːrd/', meaning: '在船(飞机、火车)上', mastery: 0 },
      { id: 4, word: 'absent', phonetic: '/ˈæbsənt/', meaning: '缺席的，不在的', mastery: 0 },
      { id: 5, word: 'absolute', phonetic: '/ˈæbsəluːt/', meaning: '绝对的，完全的', mastery: 0 }
    ],
    progress: { learned: 2, total: 5 }
  });
});

app.post('/api/learning/submit', authMiddleware, (req, res) => {
  const { wordId, remembered } = req.body;
  res.json({
    success: true,
    nextReview: remembered ? '20分钟' : '立即',
    expGained: remembered ? 10 : 5
  });
});

// ============ 复习接口 ============

app.get('/api/review/overview', authMiddleware, (req, res) => {
  res.json({
    dueToday: 15,
    dueTomorrow: 8,
    dueThisWeek: 32,
    mastery: { easy: 45, medium: 30, hard: 10, forgotten: 5 }
  });
});

app.get('/api/review/due', authMiddleware, (req, res) => {
  const now = new Date();
  res.json([
    { recordId: 101, wordId: 101, word: 'persistent', phonetic: '/pərˈsɪstənt/', definition: '坚持的，持续的', partOfSpeech: 'adj.', status: 'learning', masteryLevel: 2, reviewCount: 3, lastReview: '2026-03-30T10:00:00Z', lastReviewedAt: '2026-03-30T10:00:00Z' },
    { recordId: 102, wordId: 102, word: 'comprehensive', phonetic: '/ˌkɑːmprɪˈhensɪv/', definition: '综合的，全面的', partOfSpeech: 'adj.', status: 'learning', masteryLevel: 2, reviewCount: 2, lastReview: '2026-03-31T14:00:00Z', lastReviewedAt: '2026-03-31T14:00:00Z' },
    { recordId: 103, wordId: 103, word: 'fundamental', phonetic: '/ˌfʌndəˈmentl/', definition: '基本的，基础的', partOfSpeech: 'adj.', status: 'learning', masteryLevel: 1, reviewCount: 4, lastReview: '2026-03-29T09:00:00Z', lastReviewedAt: '2026-03-29T09:00:00Z' },
    { recordId: 104, wordId: 104, word: 'acknowledge', phonetic: '/əkˈnɑːlɪdʒ/', definition: '承认，认可', partOfSpeech: 'v.', status: 'mastered', masteryLevel: 4, reviewCount: 1, lastReview: '2026-04-01T16:00:00Z', lastReviewedAt: '2026-04-01T16:00:00Z' },
    { recordId: 105, wordId: 105, word: 'implement', phonetic: '/ˈɪmplɪment/', definition: '实施，执行', partOfSpeech: 'v.', status: 'learning', masteryLevel: 2, reviewCount: 2, lastReview: '2026-03-28T11:00:00Z', lastReviewedAt: '2026-03-28T11:00:00Z' }
  ]);
});

app.post('/api/review/submit', authMiddleware, (req, res) => {
  const { wordId, isCorrect, level } = req.body; // level: 1=没记住, 2=有点印象, 3=记住了
  // 艾宾浩斯间隔：根据反馈等级设置不同复习间隔
  const intervals = { 1: '立即', 2: '1天后', 3: '3天后' };
  const nextReview = intervals[level] || '1天后';
  
  res.json({
    message: 'Review submitted successfully',
    result: {
      wordId,
      isCorrect: level === 3,
      status: level === 3 ? 'mastered' : (level === 2 ? 'learning' : 'new'),
      masteryLevel: level,
      nextReview,
      reviewCount: Math.floor(Math.random() * 5) + 1
    }
  });
});

app.post('/api/review/batch-submit', authMiddleware, (req, res) => {
  const { reviews } = req.body;
  res.json({
    success: true,
    totalExpGained: reviews.length * 3,
    wordsReviewed: reviews.length
  });
});

// ============ 测验接口 ============

// 测验题目数据
const mockQuizWords = [
  { id: 1, word: 'abandon', phonetic: '/əˈbændən/', definition: '放弃，抛弃', partOfSpeech: 'v.' },
  { id: 2, word: 'ability', phonetic: '/əˈbɪləti/', definition: '能力，才能', partOfSpeech: 'n.' },
  { id: 3, word: 'aboard', phonetic: '/əˈbɔːrd/', definition: '在船(飞机、火车)上', partOfSpeech: 'prep.' },
  { id: 4, word: 'absent', phonetic: '/ˈæbsənt/', definition: '缺席的，不在的', partOfSpeech: 'adj.' },
  { id: 5, word: 'absolute', phonetic: '/ˈæbsəluːt/', definition: '绝对的，完全的', partOfSpeech: 'adj.' },
  { id: 6, word: 'absorb', phonetic: '/əbˈsɔːrb/', definition: '吸收，吸引', partOfSpeech: 'v.' },
  { id: 7, word: 'abstract', phonetic: '/ˈæbstrækt/', definition: '抽象的', partOfSpeech: 'adj.' },
  { id: 8, word: 'abundant', phonetic: '/əˈbʌndənt/', definition: '丰富的，充裕的', partOfSpeech: 'adj.' },
  { id: 9, word: 'academic', phonetic: '/ˌækəˈdemɪk/', definition: '学术的', partOfSpeech: 'adj.' },
  { id: 10, word: 'accelerate', phonetic: '/əkˈseləreɪt/', definition: '加速，促进', partOfSpeech: 'v.' }
];

// 获取测验题目
app.get('/api/quiz/questions', authMiddleware, (req, res) => {
  const { mode = 'choice', count = 10 } = req.query;
  const questionCount = Math.min(parseInt(count), 10);
  
  // 随机选择单词
  const shuffled = [...mockQuizWords].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, questionCount);
  
  if (mode === 'choice') {
    const questions = selected.map(word => {
      // 生成干扰项
      const distractors = mockQuizWords
        .filter(w => w.id !== word.id)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3)
        .map(w => w.definition);
      
      const options = [word.definition, ...distractors].sort(() => 0.5 - Math.random());
      
      return {
        word_id: word.id,
        word: word.word,
        phonetic: word.phonetic,
        correct_answer: word.definition,
        options
      };
    });
    
    res.json({
      mode: 'choice',
      total: questions.length,
      questions
    });
  } else {
    // 拼写题
    const questions = selected.map(word => ({
      word_id: word.id,
      definition: word.definition,
      part_of_speech: word.partOfSpeech,
      correct_answer: word.word
    }));
    
    res.json({
      mode: 'spelling',
      total: questions.length,
      questions
    });
  }
});

// 提交测验结果
app.post('/api/quiz/submit', authMiddleware, (req, res) => {
  const { mode, answers, duration_seconds } = req.body;
  
  let correctCount = 0;
  const wrongWords = [];
  
  answers.forEach(answer => {
    const isCorrect = answer.user_answer.toLowerCase().trim() === 
                      answer.correct_answer.toLowerCase().trim();
    if (isCorrect) {
      correctCount++;
    } else {
      const word = mockQuizWords.find(w => w.id === answer.word_id);
      wrongWords.push({
        word_id: answer.word_id,
        word: word?.word || '',
        definition: word?.definition || '',
        your_answer: answer.user_answer,
        correct_answer: answer.correct_answer
      });
    }
  });
  
  const total = answers.length;
  const score = Math.round((correctCount / total) * 100);
  
  res.json({
    message: 'Quiz submitted successfully',
    quiz_id: randomUUID(),
    summary: {
      total,
      correct: correctCount,
      wrong: total - correctCount,
      score,
      duration_seconds
    },
    wrong_words: wrongWords
  });
});

// 获取测验历史
app.get('/api/quiz/history', authMiddleware, (req, res) => {
  res.json({
    total: 5,
    history: [
      { id: 1, mode: 'choice', total_questions: 10, correct_count: 8, score: 80, duration_seconds: 180, created_at: '2026-04-01T10:00:00Z' },
      { id: 2, mode: 'spelling', total_questions: 10, correct_count: 6, score: 60, duration_seconds: 240, created_at: '2026-03-31T15:30:00Z' },
      { id: 3, mode: 'choice', total_questions: 10, correct_count: 9, score: 90, duration_seconds: 150, created_at: '2026-03-30T09:00:00Z' },
      { id: 4, mode: 'choice', total_questions: 10, correct_count: 7, score: 70, duration_seconds: 200, created_at: '2026-03-29T14:00:00Z' },
      { id: 5, mode: 'spelling', total_questions: 10, correct_count: 5, score: 50, duration_seconds: 300, created_at: '2026-03-28T11:00:00Z' }
    ]
  });
});

// 获取测验统计
app.get('/api/quiz/stats', authMiddleware, (req, res) => {
  res.json({
    stats: {
      total_quizzes: 15,
      total_questions: 150,
      total_correct: 108,
      average_score: 72,
      overall_accuracy: 72
    },
    weak_words: [
      { word_id: 7, word: 'abstract', definition: '抽象的', wrong_count: 3 },
      { word_id: 10, word: 'accelerate', definition: '加速，促进', wrong_count: 2 },
      { word_id: 3, word: 'aboard', definition: '在船(飞机、火车)上', wrong_count: 2 }
    ]
  });
});

// 获取测验报告
app.get('/api/quiz/report/:id', authMiddleware, (req, res) => {
  res.json({
    quiz_id: req.params.id,
    total: 10,
    correct: 8,
    wrong: 2,
    score: 80,
    wrong_words: [
      { word_id: 7, word: 'abstract', definition: '抽象的', your_answer: '摘要', correct_answer: '抽象的' },
      { word_id: 10, word: 'accelerate', definition: '加速，促进', your_answer: 'accelerater', correct_answer: 'accelerate' }
    ]
  });
});

// ============ 生词本接口 ============

// 模拟生词本数据
const mockVocabularyBook = new Map();

// 初始化演示数据
mockVocabularyBook.set('demo-user-001', [
  { id: 1, word_id: 1, word: 'abandon', phonetic: '/əˈbændən/', definition: '放弃，抛弃', part_of_speech: 'v.', note: '', created_at: '2026-04-01T10:00:00Z' },
  { id: 2, word_id: 3, word: 'aboard', phonetic: '/əˈbɔːrd/', definition: '在船(飞机、火车)上', part_of_speech: 'prep.', note: '常用于welcome aboard', created_at: '2026-04-01T09:00:00Z' },
  { id: 3, word_id: 7, word: 'abstract', phonetic: '/ˈæbstrækt/', definition: '抽象的', part_of_speech: 'adj.', note: '', created_at: '2026-03-31T15:00:00Z' }
]);

// 获取生词本列表
app.get('/api/vocabulary-book', authMiddleware, (req, res) => {
  const items = mockVocabularyBook.get(req.userId) || [];
  res.json({
    total: items.length,
    items
  });
});

// 添加单词到生词本
app.post('/api/vocabulary-book', authMiddleware, (req, res) => {
  const { word_id, note } = req.body;
  const userBook = mockVocabularyBook.get(req.userId) || [];
  
  // 检查是否已存在
  if (userBook.some(item => item.word_id === word_id)) {
    return res.status(409).json({ message: 'Word already in vocabulary book' });
  }
  
  // 查找单词信息
  const word = mockQuizWords.find(w => w.id === word_id) || mockQuizWords[0];
  
  const newItem = {
    id: Date.now(),
    word_id,
    word: word.word,
    phonetic: word.phonetic,
    definition: word.definition,
    part_of_speech: word.partOfSpeech,
    note: note || '',
    created_at: new Date().toISOString()
  };
  
  userBook.unshift(newItem);
  mockVocabularyBook.set(req.userId, userBook);
  
  res.json({ message: 'Added to vocabulary book successfully' });
});

// 从生词本移除单词
app.delete('/api/vocabulary-book/:wordId', authMiddleware, (req, res) => {
  const wordId = parseInt(req.params.wordId);
  const userBook = mockVocabularyBook.get(req.userId) || [];
  
  const filtered = userBook.filter(item => item.word_id !== wordId);
  mockVocabularyBook.set(req.userId, filtered);
  
  res.json({ message: 'Removed from vocabulary book successfully' });
});

// 检查单词是否在生词本中
app.get('/api/vocabulary-book/check/:wordId', authMiddleware, (req, res) => {
  const wordId = parseInt(req.params.wordId);
  const userBook = mockVocabularyBook.get(req.userId) || [];
  const isInBook = userBook.some(item => item.word_id === wordId);
  
  res.json({ is_in_vocabulary_book: isInBook });
});

// ============ 听写接口 ============

// 获取听写题目
app.get('/api/dictation/questions', authMiddleware, (req, res) => {
  const { count = 10 } = req.query;
  const questionCount = Math.min(parseInt(count), 10);
  
  // 随机选择单词
  const shuffled = [...mockQuizWords].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, questionCount);
  
  const questions = selected.map(word => ({
    word_id: word.id,
    definition: word.definition,
    part_of_speech: word.partOfSpeech,
    phonetic: word.phonetic,
    correct_answer: word.word
  }));
  
  res.json({
    total: questions.length,
    questions
  });
});

// 提交听写结果
app.post('/api/dictation/submit', authMiddleware, (req, res) => {
  const { answers, duration_seconds } = req.body;
  
  let correctCount = 0;
  const wrongWords = [];
  
  answers.forEach(answer => {
    const word = mockQuizWords.find(w => w.id === answer.word_id);
    const isCorrect = answer.user_answer.toLowerCase().trim() === 
                      (word?.word || '').toLowerCase().trim();
    
    if (isCorrect) {
      correctCount++;
    } else {
      wrongWords.push({
        word_id: answer.word_id,
        word: word?.word || '',
        definition: word?.definition || '',
        your_answer: answer.user_answer,
        correct_answer: word?.word || ''
      });
    }
  });
  
  const total = answers.length;
  const score = Math.round((correctCount / total) * 100);
  const wrongCount = total - correctCount;
  
  // 计算复习时间建议
  const now = new Date();
  let reviewSchedule = [];
  
  if (wrongCount === 0) {
    reviewSchedule = [
      { label: '20分钟后', time: new Date(now.getTime() + 20 * 60 * 1000).toISOString() },
      { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000).toISOString() },
      { label: '9小时后', time: new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString() }
    ];
  } else if (wrongCount <= 2) {
    reviewSchedule = [
      { label: '10分钟后', time: new Date(now.getTime() + 10 * 60 * 1000).toISOString() },
      { label: '30分钟后', time: new Date(now.getTime() + 30 * 60 * 1000).toISOString() },
      { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000).toISOString() }
    ];
  } else {
    reviewSchedule = [
      { label: '立即', time: now.toISOString() },
      { label: '15分钟后', time: new Date(now.getTime() + 15 * 60 * 1000).toISOString() },
      { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000).toISOString() }
    ];
  }
  
  res.json({
    message: 'Dictation submitted successfully',
    summary: {
      total,
      correct: correctCount,
      wrong: wrongCount,
      score,
      duration_seconds
    },
    wrong_words: wrongWords,
    review_schedule: reviewSchedule
  });
});

// 获取听写历史
app.get('/api/dictation/history', authMiddleware, (req, res) => {
  res.json({
    total: 3,
    history: [
      { id: 1, total_words: 10, correct_count: 8, score: 80, duration_seconds: 300, created_at: '2026-04-01T10:00:00Z' },
      { id: 2, total_words: 10, correct_count: 6, score: 60, duration_seconds: 420, created_at: '2026-03-31T15:00:00Z' },
      { id: 3, total_words: 10, correct_count: 9, score: 90, duration_seconds: 240, created_at: '2026-03-30T09:00:00Z' }
    ]
  });
});

// 获取听写统计
app.get('/api/dictation/stats', authMiddleware, (req, res) => {
  res.json({
    total_sessions: 5,
    total_words: 50,
    total_correct: 38,
    average_score: 76,
    accuracy: 76
  });
});

// 启动服务器
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`🎭 Mock API Server running at http://localhost:${PORT}`);
  console.log('📝 Demo account: demo@englishpro.com / demo123');
});
