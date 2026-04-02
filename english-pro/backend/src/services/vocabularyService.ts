import pool, { query, execute, transaction } from '../utils/db';
import path from 'path';
import fs from 'fs';

interface VocabularyWord {
  word: string;
  pos: string;
  meaning: string;
}

interface VocabularyList {
  id?: number;
  name: string;
  description?: string;
  isPublic?: boolean;
  wordCount?: number;
  words?: any[];
}

class VocabularyService {
  /**
   * 获取用户的所有词汇表
   */
  async getVocabularyLists(userId: number): Promise<any[]> {
    const lists = await query(
      `SELECT vl.*, COUNT(vlw.id) as word_count
       FROM vocabulary_lists vl
       LEFT JOIN vocabulary_list_words vlw ON vl.id = vlw.list_id
       WHERE vl.user_id = ? OR vl.is_public = 1
       GROUP BY vl.id
       ORDER BY vl.created_at DESC`,
      [userId]
    );

    return lists;
  }

  /**
   * 创建新词汇表
   */
  async createVocabularyList(userId: number, data: { name: string; description?: string; isPublic?: boolean }): Promise<VocabularyList> {
    const result = await execute(
      `INSERT INTO vocabulary_lists (user_id, name, description, is_public, created_at, updated_at)
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [userId, data.name, data.description || '', data.isPublic ? 1 : 0]
    );

    return {
      id: result.insertId,
      name: data.name,
      description: data.description,
      isPublic: data.isPublic,
      wordCount: 0
    };
  }

  /**
   * 获取词汇表明细
   */
  async getVocabularyListDetail(userId: number, listId: number): Promise<VocabularyList | null> {
    // 检查权限
    const lists = await query(
      `SELECT * FROM vocabulary_lists WHERE id = ? AND (user_id = ? OR is_public = 1)`,
      [listId, userId]
    );

    if (lists.length === 0) {
      return null;
    }

    const list = lists[0];

    // 获取词汇
    const words = await query(
      `SELECT vlw.*, w.word, w.pos, w.meaning
       FROM vocabulary_list_words vlw
       JOIN words w ON vlw.word_id = w.id
       WHERE vlw.list_id = ?
       ORDER BY vlw.added_at DESC`,
      [listId]
    );

    return {
      ...list,
      words: words,
      wordCount: words.length
    };
  }

  /**
   * 更新词汇表
   */
  async updateVocabularyList(userId: number, listId: number, data: { name: string; description?: string; isPublic?: boolean }): Promise<VocabularyList> {
    // 验证词汇表归属
    const lists = await query(
      `SELECT id FROM vocabulary_lists WHERE id = ? AND user_id = ?`,
      [listId, userId]
    );

    if (lists.length === 0) {
      throw new Error('词汇表不存在或无权限');
    }

    await execute(
      `UPDATE vocabulary_lists SET name = ?, description = ?, is_public = ?, updated_at = NOW() WHERE id = ?`,
      [data.name, data.description || '', data.isPublic ? 1 : 0, listId]
    );

    return {
      id: listId,
      name: data.name,
      description: data.description,
      isPublic: data.isPublic,
      wordCount: 0
    };
  }

  /**
   * 删除词汇表（带事务）
   */
  async deleteVocabularyList(userId: number, listId: number): Promise<void> {
    await transaction(async (connection) => {
      await connection.execute(
        `DELETE FROM vocabulary_list_words WHERE list_id = ?`,
        [listId]
      );

      const [result]: any = await connection.execute(
        `DELETE FROM vocabulary_lists WHERE id = ? AND user_id = ?`,
        [listId, userId]
      );

      if (result.affectedRows === 0) {
        throw new Error('词汇表不存在或无权限');
      }
    });
  }

  /**
   * 向词汇表添加单词（带事务）
   */
  async addWordsToList(userId: number, listId: number, words: VocabularyWord[]): Promise<number> {
    return await transaction(async (connection) => {
      // 验证词汇表归属
      const [lists]: any = await connection.execute(
        `SELECT id FROM vocabulary_lists WHERE id = ? AND user_id = ?`,
        [listId, userId]
      );

      if (lists.length === 0) {
        throw new Error('词汇表不存在或无权限');
      }

      let addedCount = 0;

      for (const wordData of words) {
        if (!wordData.word) continue;

        const normalizedWord = wordData.word.toLowerCase().trim();
        if (!normalizedWord) continue;

        // 查找或创建单词
        let wordId: number;
        const [existing]: any = await connection.execute(
          `SELECT id FROM words WHERE word = ?`,
          [normalizedWord]
        );

        if (existing.length > 0) {
          wordId = existing[0].id;
        } else {
          const [result]: any = await connection.execute(
            `INSERT INTO words (word, pos, meaning, created_at) VALUES (?, ?, ?, NOW())`,
            [normalizedWord, wordData.pos || 'n.', wordData.meaning || '']
          );
          wordId = result.insertId;
        }

        // 检查是否已存在关联
        const [existingLink]: any = await connection.execute(
          `SELECT id FROM vocabulary_list_words WHERE list_id = ? AND word_id = ?`,
          [listId, wordId]
        );

        if (existingLink.length === 0) {
          await connection.execute(
            `INSERT INTO vocabulary_list_words (list_id, word_id, added_at) VALUES (?, ?, NOW())`,
            [listId, wordId]
          );
          addedCount++;
        }
      }

      return addedCount;
    });
  }

  /**
   * 从词汇表删除单词
   */
  async removeWordFromList(userId: number, listId: number, wordId: number): Promise<void> {
    // 验证词汇表归属
    const lists = await query(
      `SELECT id FROM vocabulary_lists WHERE id = ? AND user_id = ?`,
      [listId, userId]
    );

    if (lists.length === 0) {
      throw new Error('词汇表不存在或无权限');
    }

    await execute(
      `DELETE FROM vocabulary_list_words WHERE list_id = ? AND word_id = ?`,
      [listId, wordId]
    );
  }

  /**
   * 创建并导入词汇表（带事务）
   */
  async createAndImport(userId: number, data: { name: string; words: VocabularyWord[] }): Promise<{ listId: number; listName: string; wordsAdded: number }> {
    return await transaction(async (connection) => {
      // 创建词汇表
      const [listResult]: any = await connection.execute(
        `INSERT INTO vocabulary_lists (user_id, name, description, is_public, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [userId, data.name, '', 0]
      );
      const listId = listResult.insertId;

      // 批量添加单词
      let wordsAdded = 0;
      for (const wordData of data.words) {
        if (!wordData.word) continue;

        const normalizedWord = wordData.word.toLowerCase().trim();
        if (!normalizedWord) continue;

        // 查找或创建单词
        let wordId: number;
        const [existing]: any = await connection.execute(
          `SELECT id FROM words WHERE word = ?`,
          [normalizedWord]
        );

        if (existing.length > 0) {
          wordId = existing[0].id;
        } else {
          const [wordResult]: any = await connection.execute(
            `INSERT INTO words (word, pos, meaning, created_at) VALUES (?, ?, ?, NOW())`,
            [normalizedWord, wordData.pos || 'n.', wordData.meaning || '']
          );
          wordId = wordResult.insertId;
        }

        // 检查是否已存在关联
        const [existingLink]: any = await connection.execute(
          `SELECT id FROM vocabulary_list_words WHERE list_id = ? AND word_id = ?`,
          [listId, wordId]
        );

        if (existingLink.length === 0) {
          await connection.execute(
            `INSERT INTO vocabulary_list_words (list_id, word_id, added_at) VALUES (?, ?, NOW())`,
            [listId, wordId]
          );
          wordsAdded++;
        }
      }

      return { listId, listName: data.name, wordsAdded };
    });
  }

  /**
   * 获取预设词汇表列表（从后端API加载）
   */
  async getPresetLists(): Promise<any[]> {
    const dataDir = path.join(__dirname, '../../data/presets');
    const presets: any[] = [];

    try {
      // 如果目录存在，从目录中读取预设列表
      if (fs.existsSync(dataDir)) {
        const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.json'));
        
        for (const file of files) {
          const presetId = file.replace('.json', '');
          const filePath = path.join(dataDir, file);
          const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          
          presets.push({
            id: presetId,
            name: data.name || presetId,
            description: data.description || '',
            wordCount: data.words?.length || 0,
            category: data.category || 'general'
          });
        }
      }
      
      // 如果目录不存在或为空，返回默认预设
      if (presets.length === 0) {
        return this.getDefaultPresets();
      }
      
      return presets;
    } catch (error) {
      console.error('读取预设词汇表失败:', error);
      return this.getDefaultPresets();
    }
  }

  /**
   * 获取默认预设词汇表（回退方案）
   */
  private getDefaultPresets(): any[] {
    return [
      {
        id: 'ielts',
        name: '雅思核心词汇',
        description: '雅思考试核心词汇',
        wordCount: 0,
        category: 'ielts'
      },
      {
        id: 'cet4',
        name: '大学英语四级',
        description: 'CET-4核心词汇',
        wordCount: 0,
        category: 'cet'
      },
      {
        id: 'cet6',
        name: '大学英语六级',
        description: 'CET-6核心词汇',
        wordCount: 0,
        category: 'cet'
      },
      {
        id: 'toefl',
        name: '托福核心词汇',
        description: '托福考试核心词汇',
        wordCount: 0,
        category: 'toefl'
      }
    ];
  }

  /**
   * 获取预设词汇表明细
   */
  async getPresetListDetail(name: string): Promise<any | null> {
    // 从本地JSON文件加载
    const dataDir = path.join(__dirname, '../../data');
    const filePath = path.join(dataDir, `${name}_vocabulary.json`);

    if (!fs.existsSync(filePath)) {
      return null;
    }

    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    return {
      name,
      words: data,
      wordCount: data.length
    };
  }

  /**
   * 添加预设词汇表到用户账户
   */
  async addPresetToUser(userId: number, presetName: string): Promise<{ listId: number; wordsAdded: number }> {
    const presetData = await this.getPresetListDetail(presetName);

    if (!presetData) {
      throw new Error('词汇表不存在');
    }

    // 创建用户词汇表
    const list = await this.createVocabularyList(userId, {
      name: presetData.name,
      description: '系统预设词汇表',
      isPublic: false
    });

    // 添加单词
    const wordsAdded = await this.addWordsToList(userId, list.id!, presetData.words);

    return { listId: list.id!, wordsAdded };
  }
}

export const vocabularyService = new VocabularyService();
export default vocabularyService;
