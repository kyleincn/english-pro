import { Request, Response } from 'express';
import * as WordModel from '../models/Word';
import * as QuizModel from '../models/Quiz';
import { query } from '../utils/db';

// 生成选择题
interface ChoiceQuestion {
  word_id: number;
  word: string;
  phonetic: string;
  correct_answer: string;
  options: string[];
}

// 生成拼写题
interface SpellingQuestion {
  word_id: number;
  definition: string;
  part_of_speech: string;
  correct_answer: string;
}

// 获取测验题目
export const getQuizQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { wordsetId, mode = 'choice', count = '10' } = req.query;
    const questionCount = Math.min(parseInt(count as string), 50);
    const wsetId = wordsetId ? parseInt(wordsetId as string) : null;

    if (wsetId && isNaN(wsetId)) {
      res.status(400).json({ message: 'Invalid wordset ID' });
      return;
    }

    // 获取单词列表
    let words: any[];
    if (wsetId) {
      words = await WordModel.getWordsByWordset(wsetId, questionCount, 0);
    } else {
      // 随机获取单词
      words = await query(
        `SELECT * FROM words ORDER BY RAND() LIMIT ?`,
        [questionCount]
      );
    }

    if (words.length === 0) {
      res.status(404).json({ message: 'No words found for quiz' });
      return;
    }

    // 根据模式生成题目
    if (mode === 'choice') {
      // 获取所有单词的中文释义作为干扰项
      const allDefinitions = await query<{ definition: string }>(
        `SELECT definition FROM words WHERE id NOT IN (?) LIMIT 100`,
        [words.map(w => w.id)]
      );
      const definitionPool = allDefinitions.map(d => d.definition.split('；')[0].split('，')[0]);

      const questions: ChoiceQuestion[] = words.map(word => {
        // 从释义池中选择3个干扰项
        const distractors: string[] = [];
        while (distractors.length < 3 && definitionPool.length > 0) {
          const randomIdx = Math.floor(Math.random() * definitionPool.length);
          const def = definitionPool[randomIdx];
          if (def !== word.definition && !distractors.includes(def)) {
            distractors.push(def);
          }
        }

        // 合并正确答案和干扰项，并打乱顺序
        const correctAnswer = word.definition.split('；')[0].split('，')[0];
        const options = [correctAnswer, ...distractors];
        // Fisher-Yates 洗牌算法
        for (let i = options.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [options[i], options[j]] = [options[j], options[i]];
        }

        return {
          word_id: word.id,
          word: word.word,
          phonetic: word.phonetic,
          correct_answer: correctAnswer,
          options
        };
      });

      res.json({
        mode: 'choice',
        total: questions.length,
        questions
      });
    } else if (mode === 'spelling') {
      const questions: SpellingQuestion[] = words.map(word => ({
        word_id: word.id,
        definition: word.definition,
        part_of_speech: word.part_of_speech,
        correct_answer: word.word
      }));

      res.json({
        mode: 'spelling',
        total: questions.length,
        questions
      });
    } else {
      res.status(400).json({ message: 'Invalid quiz mode. Use "choice" or "spelling"' });
    }
  } catch (error) {
    console.error('Get quiz questions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 提交测验结果
export const submitQuiz = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const {
      wordset_id,
      mode,
      answers,
      duration_seconds
    }: {
      wordset_id?: number;
      mode: 'choice' | 'spelling';
      answers: Array<{
        word_id: number;
        user_answer: string;
        correct_answer: string;
      }>;
      duration_seconds?: number;
    } = req.body;

    if (!mode || !answers || !Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ message: 'Invalid quiz data' });
      return;
    }

    // 计算得分
    let correctCount = 0;
    const details = answers.map(answer => {
      const isCorrect = answer.user_answer.toLowerCase().trim() === 
                        answer.correct_answer.toLowerCase().trim();
      if (isCorrect) correctCount++;
      return {
        word_id: answer.word_id,
        question_type: mode,
        user_answer: answer.user_answer,
        correct_answer: answer.correct_answer,
        is_correct: isCorrect
      };
    });

    const totalQuestions = answers.length;
    const score = Math.round((correctCount / totalQuestions) * 100);

    // 保存测验记录
    const quizId = await QuizModel.createQuizRecord(userId, {
      wordset_id,
      mode,
      total_questions: totalQuestions,
      correct_count: correctCount,
      score,
      duration_seconds
    });

    // 保存测验详情
    await QuizModel.createQuizDetails(quizId, details);

    // 获取错误单词详情
    const wrongAnswers = details.filter(d => !d.is_correct);
    const wrongWords = await Promise.all(
      wrongAnswers.map(async wa => {
        const word = await WordModel.getWordById(wa.word_id);
        return {
          word_id: wa.word_id,
          word: word?.word || '',
          definition: word?.definition || '',
          your_answer: wa.user_answer,
          correct_answer: wa.correct_answer
        };
      })
    );

    res.json({
      message: 'Quiz submitted successfully',
      quiz_id: quizId,
      summary: {
        total: totalQuestions,
        correct: correctCount,
        wrong: totalQuestions - correctCount,
        score,
        duration_seconds
      },
      wrong_words: wrongWords
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取测验历史
export const getQuizHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { limit = '10', offset = '0' } = req.query;

    const history = await QuizModel.getUserQuizHistory(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      total: history.length,
      history: history.map(h => ({
        id: h.id,
        mode: h.mode,
        total_questions: h.total_questions,
        correct_count: h.correct_count,
        score: h.score,
        duration_seconds: h.duration_seconds,
        created_at: h.created_at
      }))
    });
  } catch (error) {
    console.error('Get quiz history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取测验报告详情
export const getQuizReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { id } = req.params;
    const quizId = parseInt(id);

    if (isNaN(quizId)) {
      res.status(400).json({ message: 'Invalid quiz ID' });
      return;
    }

    // 获取测验详情
    const details = await QuizModel.getQuizDetails(quizId, userId);

    if (details.length === 0) {
      res.status(404).json({ message: 'Quiz not found' });
      return;
    }

    const wrongWords = details
      .filter(d => !d.is_correct)
      .map(d => ({
        word_id: d.word_id,
        word: d.word,
        definition: d.definition,
        your_answer: d.user_answer,
        correct_answer: d.correct_answer
      }));

    const correctCount = details.filter(d => d.is_correct).length;

    res.json({
      quiz_id: quizId,
      total: details.length,
      correct: correctCount,
      wrong: details.length - correctCount,
      score: Math.round((correctCount / details.length) * 100),
      wrong_words: wrongWords
    });
  } catch (error) {
    console.error('Get quiz report error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取测验统计
export const getQuizStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const stats = await QuizModel.getQuizStats(userId);
    const weakWords = await QuizModel.getWeakWords(userId, 20);

    res.json({
      stats: {
        total_quizzes: parseInt(stats.total_quizzes as any),
        total_questions: parseInt(stats.total_questions as any),
        total_correct: parseInt(stats.total_correct as any),
        average_score: Math.round(parseFloat(stats.average_score as any) || 0),
        overall_accuracy: stats.total_questions > 0 
          ? Math.round((stats.total_correct / stats.total_questions) * 100)
          : 0
      },
      weak_words: weakWords
    });
  } catch (error) {
    console.error('Get quiz stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
