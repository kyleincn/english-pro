-- 英进阶(EnglishPro) 数据库结构
-- 创建日期: 2026-04-01

-- 创建数据库
CREATE DATABASE IF NOT EXISTS english_pro 
  DEFAULT CHARACTER SET utf8mb4 
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE english_pro;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(50) NOT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  total_words INT UNSIGNED DEFAULT 0 COMMENT '累计学习单词数',
  streak_days INT UNSIGNED DEFAULT 0 COMMENT '连续学习天数',
  last_study_date DATE DEFAULT NULL COMMENT '最后学习日期',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_streak (streak_days DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 词库表
CREATE TABLE IF NOT EXISTS wordsets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '词库名称',
  description TEXT COMMENT '词库描述',
  word_count INT UNSIGNED DEFAULT 0 COMMENT '单词数量',
  difficulty ENUM('easy', 'medium', 'hard') DEFAULT 'medium' COMMENT '难度等级',
  category VARCHAR(50) DEFAULT NULL COMMENT '分类',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_difficulty (difficulty),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='词库表';

-- 单词表
CREATE TABLE IF NOT EXISTS words (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  word VARCHAR(100) NOT NULL COMMENT '英文单词',
  phonetic VARCHAR(100) DEFAULT NULL COMMENT '音标',
  audio_url VARCHAR(500) DEFAULT NULL COMMENT '发音URL',
  definition TEXT NOT NULL COMMENT '中文释义',
  part_of_speech VARCHAR(50) DEFAULT NULL COMMENT '词性',
  root VARCHAR(100) DEFAULT NULL COMMENT '词根',
  prefix VARCHAR(100) DEFAULT NULL COMMENT '前缀',
  suffix VARCHAR(100) DEFAULT NULL COMMENT '后缀',
  example TEXT DEFAULT NULL COMMENT '例句',
  example_translation TEXT DEFAULT NULL COMMENT '例句翻译',
  wordset_id BIGINT UNSIGNED NOT NULL COMMENT '所属词库ID',
  difficulty ENUM('easy', 'medium', 'hard') DEFAULT 'medium' COMMENT '难度等级',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (wordset_id) REFERENCES wordsets(id) ON DELETE CASCADE,
  INDEX idx_word (word),
  INDEX idx_wordset (wordset_id),
  INDEX idx_difficulty (difficulty),
  FULLTEXT INDEX idx_definition (definition)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='单词表';

-- 学习记录表
CREATE TABLE IF NOT EXISTS learning_records (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  word_id BIGINT UNSIGNED NOT NULL COMMENT '单词ID',
  status ENUM('new', 'learning', 'mastered') DEFAULT 'new' COMMENT '学习状态',
  mastery_level TINYINT UNSIGNED DEFAULT 0 COMMENT '掌握程度 0-5',
  next_review DATETIME NOT NULL COMMENT '下次复习时间',
  review_count INT UNSIGNED DEFAULT 0 COMMENT '复习次数',
  correct_count INT UNSIGNED DEFAULT 0 COMMENT '正确次数',
  wrong_count INT UNSIGNED DEFAULT 0 COMMENT '错误次数',
  last_review DATETIME DEFAULT NULL COMMENT '最后复习时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_word (user_id, word_id),
  INDEX idx_user_status (user_id, status),
  INDEX idx_next_review (user_id, next_review),
  INDEX idx_updated_at (user_id, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学习记录表';

-- 生词本表
CREATE TABLE IF NOT EXISTS vocabulary_books (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  word_id BIGINT UNSIGNED NOT NULL COMMENT '单词ID',
  note TEXT DEFAULT NULL COMMENT '用户笔记',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_word_book (user_id, word_id),
  INDEX idx_user_created (user_id, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='生词本表';

-- 学习日志表（用于统计）
CREATE TABLE IF NOT EXISTS study_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  study_date DATE NOT NULL COMMENT '学习日期',
  new_words INT UNSIGNED DEFAULT 0 COMMENT '新学单词数',
  review_words INT UNSIGNED DEFAULT 0 COMMENT '复习单词数',
  study_duration INT UNSIGNED DEFAULT 0 COMMENT '学习时长（分钟）',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_date (user_id, study_date),
  INDEX idx_study_date (study_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学习日志表';

-- 测验记录表
CREATE TABLE IF NOT EXISTS quiz_records (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  wordset_id BIGINT UNSIGNED DEFAULT NULL COMMENT '词库ID',
  mode ENUM('choice', 'spelling') NOT NULL COMMENT '测验模式',
  total_questions INT UNSIGNED NOT NULL COMMENT '总题数',
  correct_count INT UNSIGNED NOT NULL COMMENT '正确数',
  score INT UNSIGNED NOT NULL COMMENT '得分（百分比）',
  duration_seconds INT UNSIGNED DEFAULT 0 COMMENT '测验时长（秒）',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (wordset_id) REFERENCES wordsets(id) ON DELETE SET NULL,
  INDEX idx_user_created (user_id, created_at DESC),
  INDEX idx_mode (mode)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='测验记录表';

-- 测验详情表（记录每道题的答题情况）
CREATE TABLE IF NOT EXISTS quiz_details (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quiz_id BIGINT UNSIGNED NOT NULL COMMENT '测验记录ID',
  word_id BIGINT UNSIGNED NOT NULL COMMENT '单词ID',
  question_type ENUM('choice', 'spelling') NOT NULL COMMENT '题目类型',
  user_answer VARCHAR(255) NOT NULL COMMENT '用户答案',
  correct_answer VARCHAR(255) NOT NULL COMMENT '正确答案',
  is_correct BOOLEAN NOT NULL COMMENT '是否答对',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (quiz_id) REFERENCES quiz_records(id) ON DELETE CASCADE,
  FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE,
  INDEX idx_quiz_id (quiz_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='测验详情表';

-- 插入示例词库数据
INSERT INTO wordsets (name, description, word_count, difficulty, category) VALUES
('CET-6核心词汇', '大学英语六级考试核心词汇，约2000词', 2000, 'medium', '考试'),
('雅思核心词', '雅思考试高频词汇，适合出国留学备考', 3000, 'hard', '考试'),
('托福词汇', '托福考试必备词汇', 3500, 'hard', '考试'),
('职场商务英语', '职场常用商务英语词汇', 1500, 'medium', '职场'),
('日常交流词汇', '日常生活常用英语词汇', 1000, 'easy', '日常');

-- 插入示例单词数据（CET-6核心词汇）
INSERT INTO words (word, phonetic, definition, part_of_speech, root, prefix, suffix, example, example_translation, wordset_id, difficulty) VALUES
('abandon', '/əˈbændən/', '放弃，抛弃', 'v.', 'band', 'a-', '-don', 'He abandoned his car and ran for help.', '他弃车跑去求救。', 1, 'medium'),
('ability', '/əˈbɪləti/', '能力，才能', 'n.', 'abil', NULL, '-ity', 'She has the ability to speak four languages.', '她有能力说四种语言。', 1, 'easy'),
('abnormal', '/æbˈnɔːrml/', '异常的，反常的', 'adj.', 'norm', 'ab-', '-al', 'The test results were abnormal.', '测试结果异常。', 1, 'medium'),
('abolish', '/əˈbɒlɪʃ/', '废除，取消', 'v.', 'abol', NULL, '-ish', 'Slavery was abolished in the 19th century.', '奴隶制在19世纪被废除。', 1, 'hard'),
('abroad', '/əˈbrɔːd/', '在国外，到国外', 'adv.', 'broad', 'a-', NULL, 'She studied abroad for two years.', '她在国外学习了两年。', 1, 'easy'),
('absence', '/ˈæbsəns/', '缺席，不在', 'n.', 'sence', 'ab-', NULL, 'His absence from class was noticed.', '他缺课被注意到了。', 1, 'medium'),
('absolute', '/ˈæbsəluːt/', '绝对的，完全的', 'adj.', 'solute', 'ab-', NULL, 'I have absolute confidence in you.', '我对你有绝对的信心。', 1, 'medium'),
('absorb', '/əbˈsɔːrb/', '吸收，吸引', 'v.', 'sorb', 'ab-', NULL, 'Plants absorb carbon dioxide.', '植物吸收二氧化碳。', 1, 'medium'),
('abstract', '/ˈæbstrækt/', '抽象的；摘要', 'adj./n.', 'tract', 'abs-', NULL, 'The painting is very abstract.', '这幅画很抽象。', 1, 'hard'),
('abundant', '/əˈbʌndənt/', '丰富的，充裕的', 'adj.', 'und', 'ab-', '-ant', 'The region is abundant in wildlife.', '该地区野生动物丰富。', 1, 'medium'),
('abuse', '/əˈbjuːs/', '滥用；虐待', 'v./n.', 'use', 'ab-', NULL, 'Drug abuse is a serious problem.', '药物滥用是一个严重问题。', 1, 'medium'),
('academic', '/ˌækəˈdemɪk/', '学术的；学院的', 'adj.', 'dem', 'aca-', '-ic', 'She has an academic background in physics.', '她有物理学学术背景。', 1, 'medium'),
('academy', '/əˈkædəmi/', '学院，研究院', 'n.', 'dem', 'aca-', '-y', 'He was accepted into the military academy.', '他被军事学院录取了。', 1, 'medium'),
('accelerate', '/əkˈseləreɪt/', '加速，促进', 'v.', 'celer', 'ac-', '-ate', 'The car accelerated rapidly.', '汽车迅速加速。', 1, 'hard'),
('accent', '/ˈæksent/', '口音，重音', 'n.', 'cent', 'ac-', NULL, 'She speaks with a British accent.', '她说话带有英国口音。', 1, 'easy'),
('accept', '/əkˈsept/', '接受，认可', 'v.', 'cept', 'ac-', NULL, 'I accept your apology.', '我接受你的道歉。', 1, 'easy'),
('access', '/ˈækses/', '进入；使用权', 'n./v.', 'cess', 'ac-', NULL, 'I don\'t have access to that file.', '我无法访问那个文件。', 1, 'medium'),
('accident', '/ˈæksɪdənt/', '事故，意外', 'n.', 'cid', 'ac-', '-ent', 'There was a car accident on the highway.', '高速公路上发生了车祸。', 1, 'easy'),
('accompany', '/əˈkʌmpəni/', '陪伴，伴随', 'v.', 'pan', 'ac-', '-y', 'She accompanied me to the hospital.', '她陪我去医院。', 1, 'medium'),
('accomplish', '/əˈkʌmplɪʃ/', '完成，实现', 'v.', 'pli', 'ac-', '-ish', 'We accomplished our mission.', '我们完成了任务。', 1, 'medium');

-- 插入更多示例单词
INSERT INTO words (word, phonetic, definition, part_of_speech, example, example_translation, wordset_id, difficulty) VALUES
('understand', '/ˌʌndərˈstænd/', '理解，明白', 'v.', 'I couldn\'t understand what he said.', '我无法理解他说的话。', 4, 'easy'),
('communication', '/kəˌmjuːnɪˈkeɪʃn/', '交流，沟通', 'n.', 'Good communication is essential in business.', '良好的沟通在商业中至关重要。', 4, 'medium'),
('negotiation', '/nɪˌɡoʊʃiˈeɪʃn/', '谈判，协商', 'n.', 'The negotiation lasted for three hours.', '谈判持续了三个小时。', 4, 'hard'),
('presentation', '/ˌpreznˈteɪʃn/', '演示，展示', 'n.', 'He gave an excellent presentation.', '他做了一场精彩的演示。', 4, 'medium'),
('deadline', '/ˈdedlaɪn/', '截止日期', 'n.', 'The deadline is tomorrow.', '截止日期是明天。', 4, 'easy'),
('schedule', '/ˈskedʒuːl/', '日程安排', 'n./v.', 'Let me check my schedule.', '让我查看一下我的日程。', 4, 'easy'),
('conference', '/ˈkɒnfərəns/', '会议，研讨会', 'n.', 'The conference will be held in Beijing.', '会议将在北京举行。', 4, 'medium'),
('deadline', '/ˈdedlaɪn/', '截止日期', 'n.', 'We must meet the deadline.', '我们必须赶在截止日期前完成。', 4, 'easy'),
('promotion', '/prəˈmoʊʃn/', '晋升，推广', 'n.', 'He got a promotion last month.', '他上个月升职了。', 4, 'medium'),
('resign', '/rɪˈzaɪn/', '辞职', 'v.', 'She decided to resign from her position.', '她决定辞职。', 4, 'medium');
