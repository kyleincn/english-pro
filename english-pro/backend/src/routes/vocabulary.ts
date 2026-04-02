import { Router } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { vocabularyService } from '../services/vocabularyService';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// 配置 multer 用于文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB限制
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['text/csv', 'application/json', 'text/plain'];
    const allowedExts = ['.csv', '.json', '.txt'];
    const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));

    if (allowedMimes.includes(file.mimetype) || allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 CSV、JSON、TXT 格式文件'));
    }
  }
});

/**
 * 获取用户的词汇表列表
 * GET /api/vocabulary
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const lists = await vocabularyService.getVocabularyLists(userId);
    res.json({ success: true, data: lists });
  } catch (error: any) {
    console.error('获取词汇表列表失败:', error);
    res.status(500).json({ success: false, message: error.message || '获取词汇表列表失败' });
  }
});

/**
 * 创建新词汇表
 * POST /api/vocabulary
 */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const { name, description, isPublic } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: '词汇表名称不能为空' });
    }

    const list = await vocabularyService.createVocabularyList(userId, {
      name: name.trim(),
      description: description?.trim() || '',
      isPublic: isPublic || false
    });

    res.json({ success: true, data: list });
  } catch (error: any) {
    console.error('创建词汇表失败:', error);
    res.status(500).json({ success: false, message: error.message || '创建词汇表失败' });
  }
});

/**
 * 获取词汇表明细
 * GET /api/vocabulary/:id
 */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const listId = parseInt(req.params.id);

    const list = await vocabularyService.getVocabularyListDetail(userId, listId);

    if (!list) {
      return res.status(404).json({ success: false, message: '词汇表不存在' });
    }

    res.json({ success: true, data: list });
  } catch (error: any) {
    console.error('获取词汇表明细失败:', error);
    res.status(500).json({ success: false, message: error.message || '获取词汇表明细失败' });
  }
});

/**
 * 更新词汇表
 * PUT /api/vocabulary/:id
 */
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const listId = parseInt(req.params.id);
    const { name, description, isPublic } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: '词汇表名称不能为空' });
    }

    const updatedList = await vocabularyService.updateVocabularyList(userId, listId, {
      name: name.trim(),
      description: description?.trim() || '',
      isPublic: isPublic || false
    });

    res.json({ success: true, data: updatedList, message: '词汇表已更新' });
  } catch (error: any) {
    console.error('更新词汇表失败:', error);
    res.status(500).json({ success: false, message: error.message || '更新词汇表失败' });
  }
});

/**
 * 删除词汇表
 * DELETE /api/vocabulary/:id
 */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const listId = parseInt(req.params.id);

    await vocabularyService.deleteVocabularyList(userId, listId);
    res.json({ success: true, message: '词汇表已删除' });
  } catch (error: any) {
    console.error('删除词汇表失败:', error);
    res.status(500).json({ success: false, message: error.message || '删除词汇表失败' });
  }
});

/**
 * 导入词汇表（支持 CSV、JSON、TXT 格式）
 * POST /api/vocabulary/import
 *
 * CSV格式: word,pos,meaning
 * JSON格式: [{word,pos,meaning},...]
 * TXT格式: 每行一个单词或 单词|词性|释义
 */
router.post('/import', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const { listName, listId } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传文件' });
    }

    // 解析文件内容
    const words = parseFile(req.file.buffer, req.file.originalname);

    if (words.length === 0) {
      return res.status(400).json({ success: false, message: '文件中未找到有效词汇' });
    }

    // 创建新词汇表或添加到现有词汇表
    let result;
    if (listId) {
      result = await vocabularyService.addWordsToList(userId, parseInt(listId), words);
    } else {
      result = await vocabularyService.createAndImport(userId, {
        name: listName || `导入词汇表 ${new Date().toLocaleDateString()}`,
        words
      });
    }

    res.json({
      success: true,
      data: {
        listId: result.listId,
        listName: result.listName,
        wordsImported: words.length
      },
      message: `成功导入 ${words.length} 个词汇`
    });
  } catch (error: any) {
    console.error('导入词汇表失败:', error);
    res.status(500).json({ success: false, message: error.message || '导入词汇表失败' });
  }
});

/**
 * 添加单词到词汇表
 * POST /api/vocabulary/:id/words
 */
router.post('/:id/words', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const listId = parseInt(req.params.id);
    const { words } = req.body;

    if (!words || !Array.isArray(words) || words.length === 0) {
      return res.status(400).json({ success: false, message: '请提供有效的单词列表' });
    }

    const added = await vocabularyService.addWordsToList(userId, listId, words);
    res.json({ success: true, data: { count: added }, message: `成功添加 ${added} 个单词` });
  } catch (error: any) {
    console.error('添加单词失败:', error);
    res.status(500).json({ success: false, message: error.message || '添加单词失败' });
  }
});

/**
 * 从词汇表删除单词
 * DELETE /api/vocabulary/:id/words/:wordId
 */
router.delete('/:id/words/:wordId', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const listId = parseInt(req.params.id);
    const wordId = parseInt(req.params.wordId);

    await vocabularyService.removeWordFromList(userId, listId, wordId);
    res.json({ success: true, message: '单词已删除' });
  } catch (error: any) {
    console.error('删除单词失败:', error);
    res.status(500).json({ success: false, message: error.message || '删除单词失败' });
  }
});

/**
 * 获取预设词汇表（如雅思词汇）
 * GET /api/vocabulary/preset
 */
router.get('/preset/list', async (req, res) => {
  try {
    const lists = await vocabularyService.getPresetLists();
    res.json({ success: true, data: lists });
  } catch (error: any) {
    console.error('获取预设词汇表失败:', error);
    res.status(500).json({ success: false, message: error.message || '获取预设词汇表失败' });
  }
});

/**
 * 获取预设词汇表明细
 * GET /api/vocabulary/preset/:name
 */
router.get('/preset/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const list = await vocabularyService.getPresetListDetail(name);

    if (!list) {
      return res.status(404).json({ success: false, message: '词汇表不存在' });
    }

    res.json({ success: true, data: list });
  } catch (error: any) {
    console.error('获取预设词汇表明细失败:', error);
    res.status(500).json({ success: false, message: error.message || '获取预设词汇表明细失败' });
  }
});

/**
 * 添加预设词汇表到用户账户
 * POST /api/vocabulary/preset/:name/add
 */
router.post('/preset/:name/add', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const { name } = req.params;

    const result = await vocabularyService.addPresetToUser(userId, name);
    res.json({ success: true, data: result, message: '词汇表已添加到您的账户' });
  } catch (error: any) {
    console.error('添加预设词汇表失败:', error);
    res.status(500).json({ success: false, message: error.message || '添加预设词汇表失败' });
  }
});

// 文件解析函数
function parseFile(buffer: Buffer, filename: string): any[] {
  const words: any[] = [];
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));

  try {
    if (ext === '.csv') {
      // CSV 格式解析 - 使用流式解析处理大文件
      const records = parse(buffer.toString('utf-8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true, // 处理BOM头
        relax_quotes: true, // 处理引号问题
        relax_column_count: true // 允许列数不一致
      });

      records.forEach((record: any) => {
        if (record.word || record.word_en || record.english) {
          words.push({
            word: sanitizeWord(record.word || record.word_en || record.english),
            pos: sanitizePos(record.pos || record.part_of_speech || 'n.'),
            meaning: sanitizeText(record.meaning || record.definition || record.chinese || '')
          });
        }
      });
    } else if (ext === '.json') {
      // JSON 格式解析
      const content = buffer.toString('utf-8').trim();
      // 移除BOM头
      const cleanContent = content.replace(/^\uFEFF/, '');
      const data = JSON.parse(cleanContent);
      const items = Array.isArray(data) ? data : data.words || data.vocabulary || [];

      items.forEach((item: any) => {
        if (item.word || item.english) {
          words.push({
            word: sanitizeWord(item.word || item.english),
            pos: sanitizePos(item.pos || item.part || 'n.'),
            meaning: sanitizeText(item.meaning || item.definition || item.chinese || '')
          });
        }
      });
    } else {
      // TXT 格式解析 - 健壮的解析逻辑
      words.push(...parseTxtContent(buffer.toString('utf-8')));
    }
  } catch (error) {
    console.error('文件解析失败:', error);
    throw new Error('文件格式解析失败: ' + (error as Error).message);
  }

  return words;
}

// 清理单词 - 移除非法字符
function sanitizeWord(word: string): string {
  if (!word) return '';
  return word.trim().replace(/[^\w\s'-]/g, '').toLowerCase();
}

// 清理词性
function sanitizePos(pos: string): string {
  if (!pos) return 'n.';
  const validPos = ['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'pron.', 'art.', 'num.', 'int.', 'aux.', 'modal.'];
  const cleaned = pos.trim().toLowerCase();
  // 检查是否是有效的词性
  for (const vp of validPos) {
    if (cleaned.startsWith(vp)) return vp;
  }
  // 常见缩写映射
  const posMap: Record<string, string> = {
    'n': 'n.', 'noun': 'n.',
    'v': 'v.', 'verb': 'v.',
    'adj': 'adj.', 'adjective': 'adj.', 'a': 'adj.',
    'adv': 'adv.', 'adverb': 'adv.',
    'prep': 'prep.', 'preposition': 'prep.',
    'conj': 'conj.', 'conjunction': 'conj.',
    'pron': 'pron.', 'pronoun': 'pron.',
    'art': 'art.', 'article': 'art.'
  };
  return posMap[cleaned] || 'n.';
}

// 清理文本
function sanitizeText(text: string): string {
  if (!text) return '';
  return text.trim().replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F]/g, ''); // 移除控制字符
}

// 解析TXT内容 - 健壮的解析逻辑
function parseTxtContent(content: string): any[] {
  const words: any[] = [];
  const lines = content.split(/\r?\n/);
  const seenWords = new Set<string>(); // 去重

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;
    
    // 跳过注释行
    if (line.startsWith('#') || line.startsWith('//')) continue;
    
    let word: string | null = null;
    let pos = 'n.';
    let meaning = '';

    // 格式1: 单词|词性|释义 (支持多种分隔符)
    if (line.includes('|') || line.includes('\t')) {
      const separator = line.includes('\t') ? '\t' : '|';
      const parts = line.split(separator).map(p => p.trim()).filter(p => p);
      
      if (parts.length >= 1) {
        word = parts[0];
        pos = parts[1] ? sanitizePos(parts[1]) : 'n.';
        meaning = parts.slice(2).join('; ') || '';
      }
    }
    // 格式2: 单词 - 词性. 释义
    else if (line.match(/^\s*([a-zA-Z][\w\s'-]*)\s*[-–—:]\s*(.+)$/)) {
      const match = line.match(/^\s*([a-zA-Z][\w\s'-]*)\s*[-–—:]\s*(.+)$/);
      if (match) {
        word = match[1].trim();
        const rest = match[2].trim();
        // 尝试从剩余部分提取词性和释义
        const posMatch = rest.match(/^((?:n|v|adj|adv|prep|conj|pron)\.[\s.]*)(.+)$/i);
        if (posMatch) {
          pos = sanitizePos(posMatch[1]);
          meaning = posMatch[2].trim();
        } else {
          meaning = rest;
        }
      }
    }
    // 格式3: 单词 词性 释义 (空格分隔)
    else {
      // 尝试匹配: word pos meaning
      const match = line.match(/^([a-zA-Z][\w\s'-]{0,49})\s+(n\.|v\.|adj\.|adv\.|prep\.|conj\.|pron\.)\s+(.+)$/i);
      if (match) {
        word = match[1].trim();
        pos = sanitizePos(match[2]);
        meaning = match[3].trim();
      }
      // 格式4: 纯单词 (只包含字母、连字符、空格)
      else if (/^[a-zA-Z][\w\s'-]*$/.test(line) && line.length <= 50) {
        word = line;
      }
    }

    // 验证并添加单词
    if (word && isValidWord(word)) {
      const normalizedWord = sanitizeWord(word);
      if (normalizedWord && !seenWords.has(normalizedWord)) {
        seenWords.add(normalizedWord);
        words.push({
          word: normalizedWord,
          pos: sanitizePos(pos),
          meaning: sanitizeText(meaning)
        });
      }
    }
  }

  return words;
}

// 验证单词是否有效
function isValidWord(word: string): boolean {
  if (!word || word.length < 1 || word.length > 50) return false;
  // 必须包含至少一个字母
  if (!/[a-zA-Z]/.test(word)) return false;
  // 不能全是数字
  if (/^\d+$/.test(word)) return false;
  // 不能是常见的无效词
  const invalidWords = ['null', 'undefined', 'nan', 'none', 'word', 'english'];
  if (invalidWords.includes(word.toLowerCase())) return false;
  return true;
}

export default router;
