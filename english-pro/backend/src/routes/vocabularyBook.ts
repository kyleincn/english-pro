import { Router } from 'express';
import * as vocabularyBookController from '../controllers/vocabularyBookController';
import { authenticate } from '../middleware/auth';

const router = Router();

// 所有路由都需要认证
router.use(authenticate);

// 获取生词本列表
router.get('/', vocabularyBookController.getVocabularyBook);

// 添加单词到生词本
router.post('/', vocabularyBookController.addToVocabularyBook);

// 检查单词是否在生词本中
router.get('/check/:wordId', vocabularyBookController.checkWordInVocabularyBook);

// 更新生词本笔记
router.put('/:wordId/note', vocabularyBookController.updateNote);

// 从生词本移除单词
router.delete('/:wordId', vocabularyBookController.removeFromVocabularyBook);

export default router;
