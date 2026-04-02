import { Request, Response } from 'express';
import * as VocabularyBookModel from '../models/VocabularyBook';

// 添加单词到生词本
export const addToVocabularyBook = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { word_id, note } = req.body;

    if (!word_id || isNaN(parseInt(word_id))) {
      res.status(400).json({ message: 'Word ID is required' });
      return;
    }

    const success = await VocabularyBookModel.addToVocabularyBook(
      userId,
      parseInt(word_id),
      note
    );

    if (success) {
      res.json({ message: 'Added to vocabulary book successfully' });
    } else {
      res.status(409).json({ message: 'Word already in vocabulary book' });
    }
  } catch (error) {
    console.error('Add to vocabulary book error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 从生词本移除单词
export const removeFromVocabularyBook = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordId } = req.params;

    if (!wordId || isNaN(parseInt(wordId))) {
      res.status(400).json({ message: 'Invalid word ID' });
      return;
    }

    const success = await VocabularyBookModel.removeFromVocabularyBook(
      userId,
      parseInt(wordId)
    );

    if (success) {
      res.json({ message: 'Removed from vocabulary book successfully' });
    } else {
      res.status(404).json({ message: 'Word not found in vocabulary book' });
    }
  } catch (error) {
    console.error('Remove from vocabulary book error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取生词本列表
export const getVocabularyBook = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { limit = '50', offset = '0' } = req.query;

    const [items, count] = await Promise.all([
      VocabularyBookModel.getVocabularyBook(
        userId,
        parseInt(limit as string),
        parseInt(offset as string)
      ),
      VocabularyBookModel.getVocabularyBookCount(userId)
    ]);

    res.json({
      total: count,
      items: items.map(item => ({
        id: item.id,
        word_id: item.word_id,
        word: item.word,
        phonetic: item.phonetic,
        definition: item.definition,
        part_of_speech: item.part_of_speech,
        note: item.note,
        created_at: item.created_at
      }))
    });
  } catch (error) {
    console.error('Get vocabulary book error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 检查单词是否在生词本中
export const checkWordInVocabularyBook = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordId } = req.params;

    if (!wordId || isNaN(parseInt(wordId))) {
      res.status(400).json({ message: 'Invalid word ID' });
      return;
    }

    const isInBook = await VocabularyBookModel.isInVocabularyBook(
      userId,
      parseInt(wordId)
    );

    res.json({ is_in_vocabulary_book: isInBook });
  } catch (error) {
    console.error('Check vocabulary book error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 更新生词本笔记
export const updateNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordId } = req.params;
    const { note } = req.body;

    if (!wordId || isNaN(parseInt(wordId))) {
      res.status(400).json({ message: 'Invalid word ID' });
      return;
    }

    const success = await VocabularyBookModel.updateNote(
      userId,
      parseInt(wordId),
      note || ''
    );

    if (success) {
      res.json({ message: 'Note updated successfully' });
    } else {
      res.status(404).json({ message: 'Word not found in vocabulary book' });
    }
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
