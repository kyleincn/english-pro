-- =====================================================
-- 词汇表管理功能数据库结构
-- =====================================================

-- 词汇表列表
CREATE TABLE IF NOT EXISTS `vocabulary_lists` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `user_id` INT NOT NULL,
    `name` VARCHAR(100) NOT NULL COMMENT '词汇表名称',
    `description` TEXT COMMENT '词汇表描述',
    `is_public` TINYINT(1) DEFAULT 0 COMMENT '是否公开',
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_is_public` (`is_public`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 词汇表与单词关联表
CREATE TABLE IF NOT EXISTS `vocabulary_list_words` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `list_id` INT NOT NULL,
    `word_id` INT NOT NULL,
    `added_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_list_word` (`list_id`, `word_id`),
    INDEX `idx_list_id` (`list_id`),
    INDEX `idx_word_id` (`word_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 如果words表不存在，创建它（参考现有结构）
-- =====================================================
-- 注意：如果words表已存在，请忽略以下建表语句

-- CREATE TABLE IF NOT EXISTS `words` (
--     `id` INT PRIMARY KEY AUTO_INCREMENT,
--     `word` VARCHAR(100) NOT NULL UNIQUE,
--     `pos` VARCHAR(50) DEFAULT 'n.',
--     `meaning` TEXT,
--     `phonetic` VARCHAR(100),
--     `audio_url` VARCHAR(255),
--     `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
--     INDEX `idx_word` (`word`)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
