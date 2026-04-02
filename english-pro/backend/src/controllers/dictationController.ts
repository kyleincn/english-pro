import { Request, Response } from 'express';
import * as WordModel from '../models/Word';
import * as LearningRecordModel from '../models/LearningRecord';

// 艾宾浩斯遗忘曲线间隔（分钟）
const EBINGHAUS_INTERVALS = [
  20,           // 20分钟后
  60,           // 1小时后
  9 * 60,       // 9小时后
  24 * 60,      // 1天后
  2 * 24 * 60,  // 2天后
  6 * 24 * 60,  // 6天后
  31 * 24 * 60  // 31天后
];

// 获取听写题目
export const getDictationQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordsetId, count = '10' } = req.query;
    const questionCount = Math.min(parseInt(count as string), 20);

    let words;
    if (wordsetId) {
      words = await WordModel.getWordsByWordset(parseInt(wordsetId as string), 1, 100);
    } else {
      // 获取用户已学习的单词
      const records = await LearningRecordModel.getUserLearningRecords(userId, 1, 100);
      const wordIds = records.map(r => r.word_id);
      words = await WordModel.getWordsByIds(wordIds);
    }

    if (!words || words.length === 0) {
      res.status(404).json({ message: 'No words available for dictation' });
      return;
    }

    // 随机选择指定数量的单词
    const shuffled = words.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(questionCount, words.length));

    const questions = selected.map(word => ({
      word_id: word.id,
      definition: word.definition,
      part_of_speech: word.part_of_speech,
      phonetic: word.phonetic,
      correct_answer: word.word
    }));

    res.json({
      total: questions.length,
      questions
    });
  } catch (error) {
    console.error('Get dictation questions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 提交听写结果
export const submitDictation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { answers, duration_seconds } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ message: 'Answers array is required' });
      return;
    }

    let correctCount = 0;
    const wrongWords = [];
    const processedAnswers = [];

    for (const answer of answers) {
      const { word_id, user_answer } = answer;
      
      // 获取单词信息
      const word = await WordModel.getWordById(word_id);
      if (!word) continue;

      const isCorrect = user_answer.toLowerCase().trim() === word.word.toLowerCase().trim();
      
      if (isCorrect) {
        correctCount++;
      } else {
        wrongWords.push({
          word_id,
          word: word.word,
          definition: word.definition,
          your_answer: user_answer,
          correct_answer: word.word
        });
      }

      processedAnswers.push({
        word_id,
        user_answer,
        correct_answer: word.word,
        isCorrect
      });

      // 更新学习记录（如果是已学习的单词）
      try {
        await LearningRecordModel.createOrUpdate(userId, word_id, isCorrect);
      } catch (e) {
        // 忽略未学习单词的记录更新错误
      }
    }

    const total = answers.length;
    const score = Math.round((correctCount / total) * 100);

    // 计算下次复习时间建议
    const wrongCount = total - correctCount;
    const reviewSchedule = calculateReviewSchedule(wrongCount);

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
  } catch (error) {
    console.error('Submit dictation error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 计算复习时间建议
function calculateReviewSchedule(wrongCount: number) {
  const now = new Date();
  const schedules = [];

  if (wrongCount === 0) {
    // 全对，按标准艾宾浩斯周期
    schedules.push(
      { label: '20分钟后', time: new Date(now.getTime() + 20 * 60 * 1000) },
      { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000) },
      { label: '9小时后', time: new Date(now.getTime() + 9 * 60 * 60 * 1000) }
    );
  } else if (wrongCount <= 2) {
    // 错1-2题，加强复习
    schedules.push(
      { label: '10分钟后', time: new Date(now.getTime() + 10 * 60 * 1000) },
      { label: '30分钟后', time: new Date(now.getTime() + 30 * 60 * 1000) },
      { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000) }
    );
  } else {
    // 错3题以上，立即重点复习
    schedules.push(
      { label: '立即', time: now },
      { label: '15分钟后', time: new Date(now.getTime() + 15 * 60 * 1000) },
      { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000) }
    );
  }

  return schedules;
}

// 获取听写历史
export const getDictationHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // 由于目前没有专门的听写记录表，返回模拟数据
    // 实际项目中应该创建 dictation_records 表
    res.json({
      total: 0,
      history: []
    });
  } catch (error) {
    console.error('Get dictation history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取听写统计
export const getDictationStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // 返回模拟数据
    res.json({
      total_sessions: 0,
      total_words: 0,
      total_correct: 0,
      average_score: 0,
      accuracy: 0
    });
  } catch (error) {
    console.error('Get dictation stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
