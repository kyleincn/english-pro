import { Request, Response } from 'express';
import * as LearningRecordModel from '../models/LearningRecord';
import * as WordModel from '../models/Word';
import { reviewQueue } from '../utils/redis';

// 获取复习概览
export const getReviewOverview = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // 获取待复习数量
    const dueCount = await LearningRecordModel.getDueCount(userId);

    // 获取复习计划
    const reviewPlan = await reviewQueue.getReviewPlan(userId);

    // 统计各阶段复习数量
    const now = Date.now();
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const tomorrowEnd = new Date(todayEnd);
    tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);
    const weekEnd = new Date(todayEnd);
    weekEnd.setDate(weekEnd.getDate() + 7);

    let immediate = 0;
    let today = 0;
    let tomorrow = 0;
    let thisWeek = 0;

    reviewPlan.forEach(item => {
      if (item.reviewAt <= now) {
        immediate++;
      } else if (item.reviewAt <= todayEnd.getTime()) {
        today++;
      } else if (item.reviewAt <= tomorrowEnd.getTime()) {
        tomorrow++;
      } else if (item.reviewAt <= weekEnd.getTime()) {
        thisWeek++;
      }
    });

    // 获取今日已复习统计
    const todayRecords = await LearningRecordModel.getTodayRecords(userId);
    const reviewedToday = todayRecords.filter(r => r.review_count > 0).length;
    const correctToday = todayRecords.reduce((sum, r) => sum + r.correct_count, 0);
    const wrongToday = todayRecords.reduce((sum, r) => sum + r.wrong_count, 0);
    const accuracy = correctToday + wrongToday > 0 
      ? Math.round((correctToday / (correctToday + wrongToday)) * 100) 
      : 0;

    res.json({
      dueCount,
      plan: {
        immediate,
        today,
        tomorrow,
        thisWeek
      },
      todayStats: {
        reviewed: reviewedToday,
        correct: correctToday,
        wrong: wrongToday,
        accuracy
      }
    });
  } catch (error) {
    console.error('Get review overview error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取待复习单词
export const getDueWords = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { limit = '50' } = req.query;
    const limitNum = Math.min(parseInt(limit as string), 100);

    // 获取待复习的学习记录
    const records = await LearningRecordModel.getDueWords(userId, limitNum);

    // 获取单词详情
    const wordIds = records.map(r => r.word_id);
    const words = await WordModel.getWordsByIds(wordIds);

    // 合并数据
    const result = records.map(record => {
      const word = words.find(w => w.id === record.word_id);
      return {
        recordId: record.id,
        wordId: record.word_id,
        word: word?.word,
        phonetic: word?.phonetic,
        definition: word?.definition,
        partOfSpeech: word?.part_of_speech,
        example: word?.example,
        exampleTranslation: word?.example_translation,
        root: word?.root,
        prefix: word?.prefix,
        suffix: word?.suffix,
        status: record.status,
        masteryLevel: record.mastery_level,
        reviewCount: record.review_count,
        lastReview: record.last_review
      };
    });

    res.json(result);
  } catch (error) {
    console.error('Get due words error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 提交复习结果
export const submitReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordId, isCorrect } = req.body;

    if (!wordId || typeof isCorrect !== 'boolean') {
      res.status(400).json({ message: 'Word ID and isCorrect are required' });
      return;
    }

    // 更新学习记录
    const record = await LearningRecordModel.createOrUpdate(userId, wordId, isCorrect);

    // 更新复习队列
    if (record.status === 'mastered') {
      await reviewQueue.removeFromQueue(userId, wordId);
    } else {
      await reviewQueue.addToQueue(userId, wordId, record.next_review);
    }

    res.json({
      message: 'Review submitted successfully',
      result: {
        wordId,
        isCorrect,
        status: record.status,
        masteryLevel: record.mastery_level,
        nextReview: record.next_review,
        reviewCount: record.review_count
      }
    });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 批量提交复习结果
export const submitBatchReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { results } = req.body;

    if (!Array.isArray(results) || results.length === 0) {
      res.status(400).json({ message: 'Results array is required' });
      return;
    }

    const processedResults = [];

    for (const item of results) {
      const { wordId, isCorrect } = item;
      if (!wordId || typeof isCorrect !== 'boolean') continue;

      const record = await LearningRecordModel.createOrUpdate(userId, wordId, isCorrect);

      if (record.status === 'mastered') {
        await reviewQueue.removeFromQueue(userId, wordId);
      } else {
        await reviewQueue.addToQueue(userId, wordId, record.next_review);
      }

      processedResults.push({
        wordId,
        isCorrect,
        status: record.status,
        masteryLevel: record.mastery_level
      });
    }

    res.json({
      message: 'Batch review submitted successfully',
      processed: processedResults.length,
      results: processedResults
    });
  } catch (error) {
    console.error('Submit batch review error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
