import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAchievementsStore } from '../stores/achievementsStore';
import { useAuthStore } from '../stores/authStore';
import type { Badge } from '../stores/achievementsStore';
import './Achievements.css';

export default function Achievements() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showUnlockToast, setShowUnlockToast] = useState(false);
  const [unlockBadge, setUnlockBadge] = useState<Badge | null>(null);
  
  const xpBarRef = useRef<HTMLDivElement>(null);
  const overallProgressRef = useRef<HTMLDivElement>(null);
  const prevRecentBadges = useRef<string[]>([]);

  const {
    level,
    totalXP,
    currentLevelXP,
    nextLevelXP,
    levelProgress,
    badgesByCategory,
    unlockedCount,
    totalCount,
    completionRate,
    currentLevelInfo,
    nextLevelInfo,
    currentStreak,
    recentBadges,
    recentBadges,
    LEVELS
  } = useAchievementsStore();

  const { user } = useAuthStore();

  // 加载动画
  useEffect(() => {
    if (xpBarRef.current) {
      xpBarRef.current.style.width = '0%';
      setTimeout(() => {
        xpBarRef.current!.style.width = `${levelProgress}%`;
      }, 300);
    }

    if (overallProgressRef.current) {
      overallProgressRef.current.style.width = '0%';
      setTimeout(() => {
        overallProgressRef.current!.style.width = `${completionRate}%`;
      }, 500);
    }
  }, [levelProgress, completionRate]);

  // 检测新解锁徽章
  useEffect(() => {
    if (recentBadges.length > prevRecentBadges.current.length) {
      const newBadgeId = recentBadges[0]; // 最新解锁的徽章
      const allBadges = badgesByCategory('all');
      const newBadge = allBadges.find(b => b.id === newBadgeId);
      
      if (newBadge) {
        setUnlockBadge(newBadge);
        setShowUnlockToast(true);
        
        // 3秒后自动关闭
        const timer = setTimeout(() => {
          setShowUnlockToast(false);
          setUnlockBadge(null);
        }, 3000);
        
        return () => clearTimeout(timer);
      }
    }
    
    prevRecentBadges.current = recentBadges;
  }, [recentBadges, badgesByCategory]);

  // ESC关闭弹窗
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showModal) {
          setShowModal(false);
        }
        if (showUnlockToast) {
          setShowUnlockToast(false);
          setUnlockBadge(null);
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showModal, showUnlockToast]);

  const handleBadgeClick = (badge: Badge) => {
    setSelectedBadge(badge);
    setShowModal(true);
  };

  const handleShare = () => {
    const shareText = `🏆 我在英进阶 EnglishPro 已解锁 ${unlockedCount}/${totalCount} 个成就！\n\n` +
      `🔥 当前等级：Lv.${level} ${currentLevelInfo.title}\n` +
      `📊 经验值：${totalXP}/${nextLevelXP} XP\n` +
      `🔥 连续学习：${currentStreak} 天\n\n` +
      `快来和我一起学英语吧！`;

    if (navigator.share) {
      navigator.share({
        title: '英进阶 - 我的成就',
        text: shareText
      }).catch(() => {
        handleCopy(shareText);
      });
    } else if (navigator.clipboard) {
      handleCopy(shareText);
    } else {
      showToastMessage('当前浏览器不支持分享功能');
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      showToastMessage('成就信息已复制到剪贴板');
    }).catch(() => {
      showToastMessage('复制失败，请手动复制');
    });
  };

  const showToastMessage = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 2500);
  };

  const displayedBadges = badgesByCategory(selectedCategory);
  const categoryLabels = {
    all: '全部',
    learning: '📖 学习',
    streak: '🔥 打卡',
    quiz: '🎯 测验',
    special: '⭐ 特殊'
  };

  return (
    <div className="achievements-page">
      {/* 徽章解锁祝贺弹窗 */}
      {showUnlockToast && unlockBadge && (
        <>
          <div 
            className="badge-unlock-backdrop show" 
            onClick={() => {
              setShowUnlockToast(false);
              setUnlockBadge(null);
            }}
          />
          <div className="badge-unlock-toast show">
            <div className="badge-unlock-icon">{unlockBadge.icon}</div>
            <h2 className="badge-unlock-title">🎉 恭喜解锁徽章！</h2>
            <p className="badge-unlock-subtitle">{unlockBadge.name}</p>
            <p className="badge-unlock-subtitle">{unlockBadge.desc}</p>
            {unlockBadge.xp && (
              <div className="badge-unlock-xp">
                <span className="material-icons">emoji_events</span>
                <span>{unlockBadge.xp}</span>
              </div>
            )}
          </div>
        </>
      )}
      
      {/* 导航栏 */}
      <nav className="navbar" role="navigation" aria-label="主导航栏">
        <div className="nav-container">
          <div className="nav-left">
            <Link to="/profile" className="nav-back" aria-label="返回个人中心">
              <span className="material-icons">arrow_back</span>
            </Link>
            <div className="logo">
              <span className="logo-icon">🏆</span>
              <span className="logo-text">成就中心</span>
            </div>
          </div>
          <div className="nav-right">
            <button className="nav-btn" onClick={handleShare} aria-label="分享成就">
              <span className="material-icons">share</span>
              <span>分享</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {/* 等级卡片 */}
        <section className="level-section" aria-label="用户等级">
          <div className="level-card">
            <div className="level-card-bg" aria-hidden="true"></div>
            <div className="level-card-content">
              <div className="level-avatar-area">
                <div className="level-avatar">
                  <span className="level-avatar-text">{user?.username?.[0] || 'U'}</span>
                </div>
                <div className="level-rank-badge" aria-label={`等级${level}`}>
                  <span className="rank-number">{level}</span>
                </div>
                <div className="level-crown" aria-hidden="true">👑</div>
              </div>
              <div className="level-info">
                <h1 className="level-title">{currentLevelInfo.title}</h1>
                <p className="level-username">{user?.username || '学习者'}</p>
                <div
                  className="xp-bar-container"
                  role="progressbar"
                  aria-valuenow={totalXP}
                  aria-valuemin={0}
                  aria-valuemax={nextLevelXP}
                  aria-label={`经验值进度，当前${totalXP}/${nextLevelXP}`}
                >
                  <div className="xp-bar-track">
                    <div ref={xpBarRef} className="xp-bar-fill" style={{ width: `${levelProgress}%` }}>
                      <span className="xp-bar-text">{totalXP} / {nextLevelXP} XP</span>
                    </div>
                  </div>
                </div>
                <p className="xp-hint">
                  还需 {nextLevelXP - totalXP} XP 升级到下一等级
                </p>
              </div>
              {nextLevelInfo && (
                <div className="level-next-preview" aria-label="下一等级预览">
                  <div className="next-level-icon" aria-hidden="true">🌟</div>
                  <div className="next-level-info">
                    <span className="next-level-name">Lv.{nextLevelInfo.level} {nextLevelInfo.title}</span>
                    <span className="next-level-req">需要 {nextLevelInfo.xp} XP</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 成就统计概览 */}
        <section className="stats-overview" aria-label="成就统计">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon-wrap gold" aria-hidden="true">
                <span className="material-icons">emoji_events</span>
              </div>
              <div className="stat-number">{unlockedCount}</div>
              <div className="stat-label">已解锁</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon-wrap silver" aria-hidden="true">
                <span className="material-icons">lock</span>
              </div>
              <div className="stat-number">{totalCount - unlockedCount}</div>
              <div className="stat-label">未解锁</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon-wrap blue" aria-hidden="true">
                <span className="material-icons">trending_up</span>
              </div>
              <div className="stat-number">{completionRate}%</div>
              <div className="stat-label">完成率</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon-wrap fire" aria-hidden="true">
                <span className="material-icons">local_fire_department</span>
              </div>
              <div className="stat-number">{currentStreak}</div>
              <div className="stat-label">连续天数</div>
            </div>
          </div>
        </section>

        {/* 最近获得 */}
        {recentBadges.length > 0 && (
          <section className="recent-section" aria-label="最近获得的成就">
            <div className="section-header">
              <h2>🕐 最近获得</h2>
            </div>
            <div className="recent-badges" role="list">
              {recentBadges.slice(0, 3).map((badgeId, index) => {
                const badge = displayedBadges.find(b => b.id === badgeId);
                if (!badge) return null;
                const isNew = index === 0;
                return (
                  <div
                    key={badgeId}
                    className="recent-badge-item"
                    role="listitem"
                    onClick={() => handleBadgeClick(badge)}
                  >
                    <div className={`recent-badge-icon ${isNew ? 'new' : ''}`} aria-hidden="true">
                      {badge.icon}
                    </div>
                    <div className="recent-badge-info">
                      <h3>{badge.name}</h3>
                      <p>{badge.desc}</p>
                      <span className="recent-date">{badge.unlockedAt || '未知日期'}</span>
                    </div>
                    {isNew && <span className="new-tag" aria-label="新获得">NEW</span>}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 成就分类筛选 */}
        <section className="badges-section" aria-label="全部成就徽章">
          <div className="section-header">
            <h2>🎖️ 全部成就</h2>
            <span className="badge-count">{unlockedCount}/{totalCount} 已解锁</span>
          </div>

          {/* 分类标签 */}
          <div className="category-tabs" role="tablist" aria-label="成就分类">
            {Object.entries(categoryLabels).map(([key, label]) => (
              <button
                key={key}
                className={`category-tab ${selectedCategory === key ? 'active' : ''}`}
                role="tab"
                aria-selected={selectedCategory === key}
                onClick={() => setSelectedCategory(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 成就进度总览条 */}
          <div
            className="overall-progress"
            role="progressbar"
            aria-valuenow={unlockedCount}
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-label="总体成就解锁进度"
          >
            <div className="overall-progress-track">
              <div ref={overallProgressRef} className="overall-progress-fill" style={{ width: `${completionRate}%` }}>
                <span className="overall-progress-text">{completionRate}%</span>
              </div>
            </div>
            <div className="overall-progress-labels">
              <span>已解锁 {unlockedCount}</span>
              <span>总计 {totalCount}</span>
            </div>
          </div>

          {/* 成就徽章网格 */}
          <div className="badges-grid" role="list" aria-label="成就徽章列表">
            {displayedBadges.map(badge => (
              <div
                key={badge.id}
                className={`badge-item ${badge.unlocked ? 'unlocked' : 'locked'}`}
                role="listitem"
                onClick={() => handleBadgeClick(badge)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBadgeClick(badge);
                  }
                }}
                aria-label={`${badge.name}，${badge.unlocked ? '已解锁' : '未解锁'}`}
              >
                <div className="badge-icon-wrap">
                  <div className="badge-icon" aria-hidden="true">{badge.icon}</div>
                  {badge.unlocked && (
                    <div className="badge-unlocked-check" aria-hidden="true">
                      <span className="material-icons">check_circle</span>
                    </div>
                  )}
                  {!badge.unlocked && (
                    <div className="badge-lock-overlay" aria-hidden="true">
                      <span className="material-icons">lock</span>
                    </div>
                  )}
                </div>
                <div className="badge-name">{badge.name}</div>
                <div className="badge-desc">{badge.desc}</div>
                {badge.progress !== undefined && (
                  <>
                    <div className="badge-progress-bar">
                      <div className="badge-progress-fill" style={{ width: `${badge.progress}%` }}></div>
                    </div>
                    <div className="badge-progress-text">{badge.progressText}</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 等级规则说明 */}
        <section className="level-rules-section" aria-label="等级规则说明">
          <div className="section-header">
            <h2>📊 等级规则</h2>
          </div>
          <div className="level-rules-card">
            <div className="rules-table" role="table" aria-label="等级经验值对照表">
              <div className="rules-row rules-header" role="row">
                <div className="rules-cell" role="columnheader">等级</div>
                <div className="rules-cell" role="columnheader">称号</div>
                <div className="rules-cell" role="columnheader">所需XP</div>
                <div className="rules-cell" role="columnheader">状态</div>
              </div>
              {LEVELS.map(lvl => {
                const isCurrent = lvl.level === level;
                const isPast = lvl.level < level;
                return (
                  <div
                    key={lvl.level}
                    className={`rules-row ${isCurrent ? 'current-level' : ''}`}
                    role="row"
                  >
                    <div className="rules-cell" role="cell">
                      <span className={`level-dot ${isCurrent ? 'current' : isPast ? 'active' : ''}`}>
                        Lv.{lvl.level}
                      </span>
                    </div>
                    <div className="rules-cell" role="cell">{lvl.title}</div>
                    <div className="rules-cell" role="cell">{lvl.xp} XP</div>
                    <div className="rules-cell" role="cell">
                      <span className={`status-badge ${isPast ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                        {isCurrent ? '当前' : isPast ? '已达成' : '未解锁'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="xp-guide">
              <h3>💡 经验值获取方式</h3>
              <div className="xp-items">
                <div className="xp-item">
                  <span className="xp-icon" aria-hidden="true">🎴</span>
                  <span className="xp-label">学习新单词</span>
                  <span className="xp-value">+2 XP/词</span>
                </div>
                <div className="xp-item">
                  <span className="xp-icon" aria-hidden="true">🔄</span>
                  <span className="xp-label">复习单词</span>
                  <span className="xp-value">+1 XP/词</span>
                </div>
                <div className="xp-item">
                  <span className="xp-icon" aria-hidden="true">📝</span>
                  <span className="xp-label">完成测验</span>
                  <span className="xp-value">+10 XP/次</span>
                </div>
                <div className="xp-item">
                  <span className="xp-icon" aria-hidden="true">🎯</span>
                  <span className="xp-label">测验满分</span>
                  <span className="xp-value">额外 +20 XP</span>
                </div>
                <div className="xp-item">
                  <span className="xp-icon" aria-hidden="true">🔥</span>
                  <span className="xp-label">连续打卡奖励</span>
                  <span className="xp-value">天数 x 2 XP</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 徽章详情弹窗 */}
      {showModal && selectedBadge && (
        <div
          className="modal"
          role="dialog"
          aria-labelledby="badgeDetailTitle"
          aria-modal="true"
        >
          <div className="modal-backdrop" onClick={() => setShowModal(false)}></div>
          <div className="modal-content badge-modal">
            <div className="modal-header">
              <h2 id="badgeDetailTitle">成就详情</h2>
              <button
                className="close-btn"
                onClick={() => setShowModal(false)}
                aria-label="关闭详情"
              >
                <span className="material-icons">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="badge-detail-icon-wrap">
                <div className="badge-detail-icon">{selectedBadge.icon}</div>
              </div>
              <h3 className="badge-detail-name">{selectedBadge.name}</h3>
              <p className="badge-detail-desc">{selectedBadge.desc}</p>
              <div className="badge-detail-meta">
                <div className="detail-meta-item">
                  <span className="material-icons">category</span>
                  <span>{categoryLabels[selectedBadge.category]}</span>
                </div>
                {selectedBadge.unlocked && (
                  <div className="detail-meta-item">
                    <span className="material-icons">event</span>
                    <span>{selectedBadge.unlockedAt || '未知日期'} 获得</span>
                  </div>
                )}
                {selectedBadge.xp && (
                  <div className="detail-meta-item">
                    <span className="material-icons">stars</span>
                    <span>{selectedBadge.xp}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="modal-btn primary" onClick={() => setShowModal(false)}>
                知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast 提示 */}
      {showToast && (
        <div className="toast show" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
