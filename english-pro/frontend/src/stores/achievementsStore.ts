import { create } from 'zustand';

// ========================================
// 等级系统配置
// ========================================
export const LEVELS = [
  { level: 1, title: '初学者', xp: 0 },
  { level: 2, title: '入门者', xp: 500 },
  { level: 3, title: '学习者', xp: 1200 },
  { level: 4, title: '熟练者', xp: 2200 },
  { level: 5, title: '进阶学习者', xp: 3200 },
  { level: 6, title: '高级学习者', xp: 5000 },
  { level: 7, title: '精通者', xp: 7500 },
  { level: 8, title: '专家', xp: 10000 },
  { level: 9, title: '大师', xp: 15000 },
  { level: 10, title: '宗师', xp: 25000 }
];

// ========================================
// 徽章系统配置
// ========================================
export interface Badge {
  id: string;
  name: string;
  desc: string;
  icon: string;
  category: 'learning' | 'streak' | 'quiz' | 'special';
  xp?: string;
  unlocked: boolean;
  unlockedAt?: string;
  progress?: number;
  progressText?: string;
}

export const BADGES_CONFIG: Record<string, Omit<Badge, 'unlocked' | 'unlockedAt'>> = {
  // 学习类
  'words-100': {
    id: 'words-100',
    name: '初识百词',
    desc: '掌握100个单词。良好的开始是成功的一半！',
    icon: '🌱',
    category: 'learning',
    xp: '+20 XP'
  },
  'words-200': {
    id: 'words-200',
    name: '词汇达人',
    desc: '掌握200个单词。你的词汇量正在快速增长！',
    icon: '📖',
    category: 'learning',
    xp: '+30 XP'
  },
  'words-400': {
    id: 'words-400',
    name: '学者之路',
    desc: '掌握400个单词。你已经超越了大多数学习者！',
    icon: '📚',
    category: 'learning',
    xp: '+50 XP'
  },
  'words-800': {
    id: 'words-800',
    name: '词汇大师',
    desc: '掌握800个单词。距离下一个里程碑还差380个单词。',
    icon: '🎓',
    category: 'learning',
    xp: '+100 XP'
  },
  'words-1500': {
    id: 'words-1500',
    name: '词库王者',
    desc: '掌握1500个单词。继续坚持，王者之路在脚下延伸！',
    icon: '👑',
    category: 'learning',
    xp: '+200 XP'
  },

  // 打卡类
  'streak-3': {
    id: 'streak-3',
    name: '三日初勤',
    desc: '连续学习3天。万事开头难，你已经迈出了第一步！',
    icon: '🌅',
    category: 'streak',
    xp: '+15 XP'
  },
  'streak-7': {
    id: 'streak-7',
    name: '一周坚持',
    desc: '连续学习7天。坚持就是胜利！你已经建立了学习习惯。',
    icon: '🔥',
    category: 'streak',
    xp: '+50 XP'
  },
  'streak-30': {
    id: 'streak-30',
    name: '月度学霸',
    desc: '连续学习30天。一个月的坚持将让你的英语水平显著提升！',
    icon: '💪',
    category: 'streak',
    xp: '+200 XP'
  },
  'streak-100': {
    id: 'streak-100',
    name: '百日传奇',
    desc: '连续学习100天。百日如一日的坚持，你将成为传奇！',
    icon: '🌟',
    category: 'streak',
    xp: '+500 XP'
  },

  // 测验类
  'quiz-perfect': {
    id: 'quiz-perfect',
    name: '精准记忆',
    desc: '测验中连续答对10题。你的记忆力令人惊叹！',
    icon: '🎯',
    category: 'quiz',
    xp: '+30 XP'
  },
  'lightning-review': {
    id: 'lightning-review',
    name: '闪电复习',
    desc: '单日复习100个单词。闪电般的速度，令人佩服！',
    icon: '⚡',
    category: 'quiz',
    xp: '+40 XP'
  },
  'quiz-master': {
    id: 'quiz-master',
    name: '测验高手',
    desc: '测验正确率达到95%以上。你的词汇掌握程度非常高！',
    icon: '🏅',
    category: 'quiz',
    xp: '+35 XP'
  },
  'quiz-champion': {
    id: 'quiz-champion',
    name: '满分达人',
    desc: '完成一次满分测验。零错误，完美表现！',
    icon: '🏆',
    category: 'quiz',
    xp: '+50 XP'
  },
  'quiz-100': {
    id: 'quiz-100',
    name: '百测将军',
    desc: '累计完成100次测验。百炼成钢，你就是将军！',
    icon: '🎖️',
    category: 'quiz',
    xp: '+150 XP'
  },

  // 特殊类
  'first-login': {
    id: 'first-login',
    name: '初来乍到',
    desc: '首次登录英进阶应用。欢迎开始你的英语学习之旅！',
    icon: '🚀',
    category: 'special',
    xp: '+10 XP'
  },
  'first-review': {
    id: 'first-review',
    name: '复习入门',
    desc: '完成首次复习。复习是巩固记忆的关键步骤！',
    icon: '🔄',
    category: 'special',
    xp: '+15 XP'
  },
  'night-owl': {
    id: 'night-owl',
    name: '夜猫子',
    desc: '在22点后进行学习。挑灯夜读，刻苦精神值得赞扬！',
    icon: '🦉',
    category: 'special',
    xp: '+10 XP'
  },
  'early-bird': {
    id: 'early-bird',
    name: '早起鸟',
    desc: '在早上7点前开始学习。一日之计在于晨！',
    icon: '🐦',
    category: 'special',
    xp: '+10 XP'
  },
  'vocab-collector': {
    id: 'vocab-collector',
    name: '生词收集者',
    desc: '添加50个生词到生词本。收集生词是扩展词汇的好方法！',
    icon: '🔖',
    category: 'special',
    xp: '+25 XP'
  },
  'dictation-star': {
    id: 'dictation-star',
    name: '听写之星',
    desc: '听写练习正确率达到100%。完美的听力辨识能力！',
    icon: '✨',
    category: 'special',
    xp: '+40 XP'
  },
  'all-clear': {
    id: 'all-clear',
    name: '全部清零',
    desc: '清空生词本一次。所有生词都已掌握！',
    icon: '🧹',
    category: 'special',
    xp: '+30 XP'
  }
};

// ========================================
// Store类型定义
// ========================================
interface AchievementsState {
  // 等级数据
  level: number;
  totalXP: number;
  currentLevelXP: number;
  nextLevelXP: number;
  levelProgress: number;

  // 徽章数据
  badges: Badge[];
  unlockedBadges: string[];
  recentBadges: string[];

  // 统计数据
  totalWordsLearned: number;
  totalReviewsCompleted: number;
  totalQuizzesCompleted: number;
  currentStreak: number;
  vocabularyWordsCount: number;

  // Actions
  addXP: (amount: number, streakMultiplier?: number) => void;
  unlockBadge: (badgeId: string) => void;
  checkBadges: () => void;
  updateStats: (stats: Partial<{
    totalWordsLearned: number;
    totalReviewsCompleted: number;
    totalQuizzesCompleted: number;
    currentStreak: number;
    vocabularyWordsCount: number;
  }>) => void;
  resetData: () => void;
  loadData: () => void;
  saveData: () => void;

  // Getters
  currentLevelInfo: typeof LEVELS[0];
  nextLevelInfo: typeof LEVELS[0] | null;
  badgesByCategory: (category: string) => Badge[];
  unlockedCount: number;
  totalCount: number;
  completionRate: number;
}

// ========================================
// Store实现
// ========================================
const STORAGE_KEY = 'english-pro-achievements';

const loadFromStorage = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

const saveToStorage = (data: any) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save achievements:', error);
  }
};

const calculateLevel = (totalXP: number) => {
  let currentLevel = 1;
  let currentLevelXP = 0;
  let nextLevelXP = LEVELS[1].xp;

  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].xp) {
      currentLevel = LEVELS[i].level;
      currentLevelXP = LEVELS[i].xp;
      nextLevelXP = i < LEVELS.length - 1 ? LEVELS[i + 1].xp : LEVELS[i].xp;
      break;
    }
  }

  const progress = nextLevelXP > currentLevelXP
    ? ((totalXP - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100
    : 100;

  return { currentLevel, currentLevelXP, nextLevelXP, progress };
};

export const useAchievementsStore = create<AchievementsState>((set, get) => {
  const savedData = loadFromStorage();

  // 初始化徽章数据
  const initBadges = (): Badge[] => {
    const unlockedMap = savedData?.unlockedBadges || {};
    return Object.values(BADGES_CONFIG).map(config => ({
      ...config,
      unlocked: !!unlockedMap[config.id],
      unlockedAt: unlockedMap[config.id] || undefined
    }));
  };

  // 初始化状态
  const initialState = savedData || {
    level: 1,
    totalXP: 0,
    totalWordsLearned: 0,
    totalReviewsCompleted: 0,
    totalQuizzesCompleted: 0,
    currentStreak: 0,
    vocabularyWordsCount: 0,
    unlockedBadges: [],
    recentBadges: []
  };

  const levelInfo = calculateLevel(initialState.totalXP);
  const badges = initBadges();

  return {
    // 等级数据
    level: levelInfo.currentLevel,
    totalXP: initialState.totalXP,
    currentLevelXP: levelInfo.currentLevelXP,
    nextLevelXP: levelInfo.nextLevelXP,
    levelProgress: levelInfo.progress,

    // 徽章数据
    badges,
    unlockedBadges: initialState.unlockedBadges,
    recentBadges: initialState.recentBadges || [],

    // 统计数据
    totalWordsLearned: initialState.totalWordsLearned,
    totalReviewsCompleted: initialState.totalReviewsCompleted,
    totalQuizzesCompleted: initialState.totalQuizzesCompleted,
    currentStreak: initialState.currentStreak,
    vocabularyWordsCount: initialState.vocabularyWordsCount,

    // Actions
    addXP: (amount: number, streakMultiplier?: number) => {
      const state = get();
      const finalXP = streakMultiplier ? amount * streakMultiplier : amount;
      const newTotalXP = state.totalXP + finalXP;

      const levelInfo = calculateLevel(newTotalXP);

      set({
        totalXP: newTotalXP,
        level: levelInfo.currentLevel,
        currentLevelXP: levelInfo.currentLevelXP,
        nextLevelXP: levelInfo.nextLevelXP,
        levelProgress: levelInfo.progress
      });

      get().saveData();
    },

    unlockBadge: (badgeId: string) => {
      const state = get();
      if (state.unlockedBadges.includes(badgeId)) return;

      const newUnlocked = [...state.unlockedBadges, badgeId];
      const newRecent = [badgeId, ...state.recentBadges].slice(0, 10);

      const config = BADGES_CONFIG[badgeId];
      if (config?.xp) {
        // 解析XP值
        const xpMatch = config.xp.match(/\d+/);
        if (xpMatch) {
          get().addXP(parseInt(xpMatch[0]));
        }
      }

      set({
        unlockedBadges: newUnlocked,
        recentBadges: newRecent,
        badges: state.badges.map(badge =>
          badge.id === badgeId
            ? { ...badge, unlocked: true, unlockedAt: new Date().toISOString().split('T')[0] }
            : badge
        )
      });

      get().saveData();
    },

    checkBadges: () => {
      const state = get();
      const stats = {
        wordsLearned: state.totalWordsLearned,
        streak: state.currentStreak,
        quizzes: state.totalQuizzesCompleted,
        vocabulary: state.vocabularyWordsCount
      };

      // 学习类徽章检查
      if (stats.wordsLearned >= 100 && !state.unlockedBadges.includes('words-100')) {
        get().unlockBadge('words-100');
      }
      if (stats.wordsLearned >= 200 && !state.unlockedBadges.includes('words-200')) {
        get().unlockBadge('words-200');
      }
      if (stats.wordsLearned >= 400 && !state.unlockedBadges.includes('words-400')) {
        get().unlockBadge('words-400');
      }
      if (stats.wordsLearned >= 800 && !state.unlockedBadges.includes('words-800')) {
        get().unlockBadge('words-800');
      }
      if (stats.wordsLearned >= 1500 && !state.unlockedBadges.includes('words-1500')) {
        get().unlockBadge('words-1500');
      }

      // 打卡类徽章检查
      if (stats.streak >= 3 && !state.unlockedBadges.includes('streak-3')) {
        get().unlockBadge('streak-3');
      }
      if (stats.streak >= 7 && !state.unlockedBadges.includes('streak-7')) {
        get().unlockBadge('streak-7');
      }
      if (stats.streak >= 30 && !state.unlockedBadges.includes('streak-30')) {
        get().unlockBadge('streak-30');
      }
      if (stats.streak >= 100 && !state.unlockedBadges.includes('streak-100')) {
        get().unlockBadge('streak-100');
      }

      // 测验类徽章检查
      if (stats.quizzes >= 100 && !state.unlockedBadges.includes('quiz-100')) {
        get().unlockBadge('quiz-100');
      }
    },

    updateStats: (stats) => {
      set(stats);
      get().checkBadges();
      get().saveData();
    },

    resetData: () => {
      localStorage.removeItem(STORAGE_KEY);
      const levelInfo = calculateLevel(0);
      const badges = Object.values(BADGES_CONFIG).map(config => ({
        ...config,
        unlocked: false,
        unlockedAt: undefined
      }));
      
      set({
        level: 1,
        totalXP: 0,
        currentLevelXP: 0,
        nextLevelXP: LEVELS[1].xp,
        levelProgress: 0,
        badges,
        unlockedBadges: [],
        recentBadges: [],
        totalWordsLearned: 0,
        totalReviewsCompleted: 0,
        totalQuizzesCompleted: 0,
        currentStreak: 0,
        vocabularyWordsCount: 0
      });
    },

    loadData: () => {
      const data = loadFromStorage();
      if (data) {
        const levelInfo = calculateLevel(data.totalXP);
        const badges = Object.values(BADGES_CONFIG).map(config => ({
          ...config,
          unlocked: !!data.unlockedBadges?.includes(config.id),
          unlockedAt: data.unlockedBadges?.find((id: string) => id === config.id)
        }));

        set({
          level: levelInfo.currentLevel,
          totalXP: data.totalXP,
          currentLevelXP: levelInfo.currentLevelXP,
          nextLevelXP: levelInfo.nextLevelXP,
          levelProgress: levelInfo.progress,
          badges,
          unlockedBadges: data.unlockedBadges || [],
          recentBadges: data.recentBadges || [],
          totalWordsLearned: data.totalWordsLearned || 0,
          totalReviewsCompleted: data.totalReviewsCompleted || 0,
          totalQuizzesCompleted: data.totalQuizzesCompleted || 0,
          currentStreak: data.currentStreak || 0,
          vocabularyWordsCount: data.vocabularyWordsCount || 0
        });
      }
    },

    saveData: () => {
      const state = get();
      const data = {
        level: state.level,
        totalXP: state.totalXP,
        totalWordsLearned: state.totalWordsLearned,
        totalReviewsCompleted: state.totalReviewsCompleted,
        totalQuizzesCompleted: state.totalQuizzesCompleted,
        currentStreak: state.currentStreak,
        vocabularyWordsCount: state.vocabularyWordsCount,
        unlockedBadges: state.unlockedBadges,
        recentBadges: state.recentBadges
      };
      saveToStorage(data);
    },

    // Getters
    get currentLevelInfo() {
      const state = get();
      return LEVELS.find(l => l.level === state.level) || LEVELS[0];
    },

    get nextLevelInfo() {
      const state = get();
      return LEVELS.find(l => l.level === state.level + 1) || null;
    },

    badgesByCategory: (category: string) => {
      const state = get();
      return state.badges.filter(badge =>
        category === 'all' || badge.category === category
      );
    },

    get unlockedCount() {
      return get().badges.filter(b => b.unlocked).length;
    },

    get totalCount() {
      return get().badges.length;
    },

    get completionRate() {
      const state = get();
      return state.badges.length > 0
        ? Math.round((state.unlockedBadges.length / state.badges.length) * 100)
        : 0;
    }
  };
});
