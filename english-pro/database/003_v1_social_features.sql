-- 英进阶(EnglishPro) V1.1 社交版 数据库迁移脚本
-- 创建日期: 2026-04-02
-- 版本: 003_v1_social_features
-- 说明: 社交版核心功能（好友、挑战、小组、学习动态）

USE english_pro;

-- =============================================
-- 1. 好友关系表
-- =============================================
CREATE TABLE IF NOT EXISTS friendships (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  friend_id BIGINT UNSIGNED NOT NULL COMMENT '好友用户ID',
  status ENUM('pending', 'accepted', 'blocked') NOT NULL DEFAULT 'pending' COMMENT '关系状态: 待确认/已接受/已拉黑',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
  -- 唯一约束: 防止重复好友关系
  UNIQUE KEY unique_friendship (user_id, friend_id),
  -- 索引优化
  INDEX idx_status (status),
  INDEX idx_user_status (user_id, status),
  INDEX idx_friend_status (friend_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友关系表';

-- =============================================
-- 2. 好友邀请表（邀请码方式添加好友）
-- =============================================
CREATE TABLE IF NOT EXISTS friend_invites (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  inviter_id BIGINT UNSIGNED NOT NULL COMMENT '邀请人ID',
  invite_code VARCHAR(20) NOT NULL COMMENT '邀请码: INV-{8位随机字符}',
  expires_at DATETIME NOT NULL COMMENT '过期时间',
  used BOOLEAN NOT NULL DEFAULT FALSE COMMENT '是否已使用',
  used_by_id BIGINT UNSIGNED DEFAULT NULL COMMENT '使用者ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (inviter_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (used_by_id) REFERENCES users(id) ON DELETE SET NULL,
  -- 唯一约束: 邀请码唯一
  UNIQUE KEY unique_invite_code (invite_code),
  -- 索引优化
  INDEX idx_inviter (inviter_id),
  INDEX idx_expires (expires_at),
  INDEX idx_used (used)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友邀请表';

-- =============================================
-- 3. 学习挑战表
-- =============================================
CREATE TABLE IF NOT EXISTS challenges (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  challenger_id BIGINT UNSIGNED NOT NULL COMMENT '挑战发起者ID',
  challenged_id BIGINT UNSIGNED NOT NULL COMMENT '挑战接受者ID',
  challenge_type ENUM('friend', 'class') NOT NULL DEFAULT 'friend' COMMENT '挑战类型: 好友对战/班级对战',
  period_type ENUM('daily', 'weekly') NOT NULL DEFAULT 'daily' COMMENT '周期类型: 日挑战/周挑战',
  goal INT UNSIGNED NOT NULL COMMENT '目标值(单词数/天数/正确率%)',
  score_rule VARCHAR(50) NOT NULL DEFAULT 'words_count' COMMENT '评分规则: words_count/days/accuracy',
  reward_xp INT UNSIGNED NOT NULL DEFAULT 100 COMMENT '奖励XP基数',
  winner_id BIGINT UNSIGNED DEFAULT NULL COMMENT '胜者用户ID',
  loser_id BIGINT UNSIGNED DEFAULT NULL COMMENT '败者用户ID',
  status ENUM('pending', 'active', 'completed', 'cancelled', 'declined', 'expired') NOT NULL DEFAULT 'pending' COMMENT '挑战状态',
  start_date DATE DEFAULT NULL COMMENT '开始日期',
  end_date DATE DEFAULT NULL COMMENT '结束日期',
  challenger_progress INT UNSIGNED DEFAULT 0 COMMENT '挑战者当前进度',
  challenged_progress INT UNSIGNED DEFAULT 0 COMMENT '被挑战者当前进度',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (challenger_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (challenged_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (winner_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (loser_id) REFERENCES users(id) ON DELETE SET NULL,
  -- 索引优化
  INDEX idx_status (status),
  INDEX idx_challenger (challenger_id),
  INDEX idx_challenged (challenged_id),
  INDEX idx_period (period_type),
  INDEX idx_end_date (end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学习挑战表';

-- =============================================
-- 4. 学习小组表
-- =============================================
CREATE TABLE IF NOT EXISTS study_groups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '小组名称',
  description TEXT DEFAULT NULL COMMENT '小组描述',
  owner_id BIGINT UNSIGNED NOT NULL COMMENT '创建者ID(群主)',
  goal_type ENUM('words', 'days', 'accuracy') DEFAULT NULL COMMENT '目标类型: 单词数/天数/正确率',
  goal_target INT UNSIGNED DEFAULT NULL COMMENT '目标值',
  visibility ENUM('public', 'private') NOT NULL DEFAULT 'private' COMMENT '可见性: 公开/私密',
  invite_code VARCHAR(20) DEFAULT NULL COMMENT '邀请码',
  member_count INT UNSIGNED NOT NULL DEFAULT 1 COMMENT '当前成员数',
  max_members INT UNSIGNED NOT NULL DEFAULT 50 COMMENT '最大成员数',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  -- 索引优化
  INDEX idx_owner (owner_id),
  INDEX idx_visibility (visibility),
  INDEX idx_invite_code (invite_code),
  INDEX idx_member_count (member_count DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学习小组表';

-- NOTE: 小组目标状态(pending/active/achieved/failed)暂由API层基于goal_target与成员贡献值动态计算，
-- 暂不持久化。后续若需周期化结算、历史归档或失败原因分析，可升级为独立目标周期表：
-- 建议表名: group_goal_cycles / goal_snapshots

-- =============================================
-- 5. 小组成员表
-- =============================================
CREATE TABLE IF NOT EXISTS group_members (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_id BIGINT UNSIGNED NOT NULL COMMENT '小组ID',
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  role ENUM('owner', 'admin', 'member') NOT NULL DEFAULT 'member' COMMENT '角色: 群主/管理员/成员',
  weekly_contribution INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '本周贡献值(学习量)',
  total_contribution INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '累计贡献值',
  streak_days INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '连续打卡天数',
  remind_opt_in BOOLEAN NOT NULL DEFAULT TRUE COMMENT '打卡提醒开关',
  last_checkin DATE DEFAULT NULL COMMENT '最后打卡日期',
  join_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  -- 唯一约束: 防止重复加入同一小组
  UNIQUE KEY unique_member (group_id, user_id),
  -- 索引优化
  INDEX idx_group_role (group_id, role),
  INDEX idx_user_group (user_id),
  INDEX idx_weekly_contribution (group_id, weekly_contribution DESC),
  INDEX idx_streak (group_id, streak_days DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='小组成员表';

-- =============================================
-- 6. 学习动态表（学习圈/好友动态）
-- =============================================
CREATE TABLE IF NOT EXISTS activity_feed (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '动态发布者ID',
  activity_type ENUM('study', 'challenge', 'achievement', 'checkin', 'group') NOT NULL COMMENT '动态类型',
  content JSON DEFAULT NULL COMMENT '动态内容(可扩展存储额外信息)',
  target_id BIGINT UNSIGNED DEFAULT NULL COMMENT '关联目标ID(如挑战ID/徽章ID/小组ID)',
  target_type VARCHAR(50) DEFAULT NULL COMMENT '关联目标类型',
  visibility ENUM('public', 'friends', 'group', 'private') NOT NULL DEFAULT 'friends' COMMENT '可见性',
  group_id BIGINT UNSIGNED DEFAULT NULL COMMENT '如果是小组动态,记录小组ID',
  xp_earned INT UNSIGNED DEFAULT 0 COMMENT '本次获得XP',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE SET NULL,
  -- 索引优化(倒序便于动态流查询)
  INDEX idx_user_created (user_id, created_at DESC),
  INDEX idx_visibility_created (visibility, created_at DESC),
  INDEX idx_group_created (group_id, created_at DESC),
  INDEX idx_activity_type (activity_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学习动态表';

-- =============================================
-- 7. 用户隐私设置表
-- =============================================
CREATE TABLE IF NOT EXISTS user_privacy_settings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  profile_visibility ENUM('public', 'friends', 'private') NOT NULL DEFAULT 'friends' COMMENT '个人资料可见性',
  activity_visibility ENUM('public', 'friends', 'group', 'private') NOT NULL DEFAULT 'friends' COMMENT '动态可见性',
  learning_stats_visibility ENUM('public', 'friends', 'private') NOT NULL DEFAULT 'friends' COMMENT '学习数据可见性',
  allow_friend_requests BOOLEAN NOT NULL DEFAULT TRUE COMMENT '是否允许被添加好友',
  allow_group_invites BOOLEAN NOT NULL DEFAULT TRUE COMMENT '是否允许被邀请加入小组',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  -- 唯一约束
  UNIQUE KEY unique_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户隐私设置表';

-- =============================================
-- 8. 挑战连胜记录表
-- =============================================
CREATE TABLE IF NOT EXISTS challenge_streaks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  current_streak INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当前连胜次数',
  max_streak INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '历史最高连胜',
  last_win_date DATE DEFAULT NULL COMMENT '上次获胜日期',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- 外键约束
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  -- 唯一约束
  UNIQUE KEY unique_user_streak (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='挑战连胜记录表';

-- =============================================
-- 触发器: 小组创建时自动添加创建者为成员
-- =============================================
DELIMITER //
CREATE TRIGGER after_group_create
AFTER INSERT ON study_groups
FOR EACH ROW
BEGIN
  INSERT INTO group_members (group_id, user_id, role, join_date)
  VALUES (NEW.id, NEW.owner_id, 'owner', NOW());
END//
DELIMITER ;

-- =============================================
-- 触发器: 好友关系接受后创建反向记录
-- =============================================
DELIMITER //
CREATE TRIGGER after_friendship_accept
AFTER UPDATE ON friendships
FOR EACH ROW
BEGIN
  IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
    INSERT IGNORE INTO friendships (user_id, friend_id, status, created_at, updated_at)
    VALUES (NEW.friend_id, NEW.user_id, 'accepted', NOW(), NOW());
  END IF;
END//
DELIMITER ;

-- =============================================
-- 触发器: 更新小组成员数
-- =============================================
DELIMITER //
CREATE TRIGGER after_member_join
AFTER INSERT ON group_members
FOR EACH ROW
BEGIN
  UPDATE study_groups SET member_count = member_count + 1 WHERE id = NEW.group_id;
END//
DELIMITER ;

DELIMITER //
CREATE TRIGGER after_member_leave
AFTER DELETE ON group_members
FOR EACH ROW
BEGIN
  UPDATE study_groups SET member_count = member_count - 1 WHERE id = OLD.group_id AND member_count > 0;
END//
DELIMITER ;
