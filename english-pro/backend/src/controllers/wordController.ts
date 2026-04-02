import { Request, Response } from 'express';
import * as WordModel from '../models/Word';
import * as LearningRecordModel from '../models/LearningRecord';
import { reviewQueue } from '../utils/redis';

// 获取所有词库
export const getWordsets = async (req: Request, res: Response): Promise<void> => {
  try {
    const wordsets = await WordModel.getAllWordsets();
    res.json(wordsets);
  } catch (error) {
    console.error('Get wordsets error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取词库详情
export const getWordsetDetail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const wordsetId = parseInt(id as string);

    if (isNaN(wordsetId)) {
      res.status(400).json({ message: 'Invalid wordset ID' });
      return;
    }

    const wordset = await WordModel.getWordsetById(wordsetId);
    if (!wordset) {
      res.status(404).json({ message: 'Wordset not found' });
      return;
    }

    res.json(wordset);
  } catch (error) {
    console.error('Get wordset detail error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取词库单词列表
export const getWords = async (req: Request, res: Response): Promise<void> => {
  try {
    const { wordsetId } = req.params;
    const { page = '1', limit = '20' } = req.query;

    const id = parseInt(wordsetId as string);
    if (isNaN(id)) {
      res.status(400).json({ message: 'Invalid wordset ID' });
      return;
    }

    const pageNum = parseInt(page as string);
    const limitNum = Math.min(parseInt(limit as string), 100);
    const offset = (pageNum - 1) * limitNum;

    const words = await WordModel.getWordsByWordset(id, limitNum, offset);
    const total = await WordModel.getWordsetCount(id);

    res.json({
      data: words,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Get words error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取单词详情
export const getWordDetail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const wordId = parseInt(id as string);

    if (isNaN(wordId)) {
      res.status(400).json({ message: 'Invalid word ID' });
      return;
    }

    const word = await WordModel.findById(wordId);
    if (!word) {
      res.status(404).json({ message: 'Word not found' });
      return;
    }

    res.json(word);
  } catch (error) {
    console.error('Get word detail error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 搜索单词
export const searchWords = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({ message: 'Search query is required' });
      return;
    }

    const words = await WordModel.searchWords(q);
    res.json(words);
  } catch (error) {
    console.error('Search words error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取今日学习单词
export const getTodayWords = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordsetId, count = '20' } = req.query;

    if (!wordsetId) {
      res.status(400).json({ message: 'Wordset ID is required' });
      return;
    }

    const wId = parseInt(wordsetId as string);
    const c = Math.min(parseInt(count as string), 50);

    // 获取用户已学习的单词ID
    const learnedRecords = await LearningRecordModel.getByUserId(userId);
    const learnedWordIds = learnedRecords.map(r => r.word_id);

    // 获取新单词
    let words = await WordModel.getRandomWords(wId, c, learnedWordIds);

    // 如果新单词不足，补充已学习但掌握度低的单词
    if (words.length < c) {
      const lowMasteryRecords = learnedRecords
        .filter(r => r.mastery_level < 3)
        .slice(0, c - words.length);
      
      if (lowMasteryRecords.length > 0) {
        const additionalWords = await WordModel.getWordsByIds(
          lowMasteryRecords.map(r => r.word_id)
        );
        words = [...words, ...additionalWords];
      }
    }

    res.json(words);
  } catch (error) {
    console.error('Get today words error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 提交学习结果
export const submitLearning = async (req: Request, res: Response): Promise<void> => {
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

    // 创建或更新学习记录
    const record = await LearningRecordModel.createOrUpdate(userId, wordId, isCorrect);

    // 添加到复习队列
    await reviewQueue.addToQueue(userId, wordId, record.next_review);

    res.json({
      message: 'Learning record saved',
      record: {
        id: record.id,
        status: record.status,
        mastery_level: record.mastery_level,
        next_review: record.next_review,
        review_count: record.review_count
      }
    });
  } catch (error) {
    console.error('Submit learning error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
