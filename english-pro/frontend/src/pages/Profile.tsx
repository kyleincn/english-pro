import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDashboardStore } from '../stores/dashboardStore';
import { useVocabularyBookStore } from '../stores/vocabularyBookStore';
import './Profile.css';

export default function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { stats, fetchStats } = useDashboardStore();
  const { items, total, isLoading, fetchVocabularyBook, removeFromVocabularyBook } = useVocabularyBookStore();
  
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteWordId, setDeleteWordId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'vocabulary'>('overview');
  const [removingWordId, setRemovingWordId] = useState<number | null>(null);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'vocabulary') {
      fetchVocabularyBook();
    }
  }, [activeTab, fetchVocabularyBook]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleRemoveWord = (wordId: number) => {
    setDeleteWordId(wordId);
    setShowDeleteConfirm(true);
  };

  const confirmRemoveWord = async () => {
    if (deleteWordId) {
      setRemovingWordId(deleteWordId);
      await removeFromVocabularyBook(deleteWordId);
      setRemovingWordId(null);
    }
    setShowDeleteConfirm(false);
    setDeleteWordId(null);
  };

  return (
    <div className="profile-page">
      {/* 顶部导航 */}
      <nav className="top-nav">
        <div className="nav-brand">
          <span className="logo">📚</span>
          <span className="brand-name">英进阶</span>
        </div>
        <div className="nav-links">
          <Link to="/dashboard" className="nav-link">首页</Link>
          <Link to="/learning" className="nav-link">学习</Link>
          <Link to="/review" className="nav-link">复习</Link>
          <Link to="/quiz" className="nav-link">测验</Link>
          <Link to="/profile" className="nav-link active">我的</Link>
        </div>
        <div className="nav-user">
          <span className="username">{user?.username}</span>
          <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
        </div>
      </nav>

      <div className="profile-content">
        {/* 用户信息卡片 */}
        <div className="user-card">
          <div className="user-avatar">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.username} />
            ) : (
              <div className="avatar-placeholder">
                {user?.username?.[0]?.toUpperCase()}
              </div>
            )}
          </div>
          <div className="user-info">
            <h2 className="username">{user?.username}</h2>
            <p className="email">{user?.email}</p>
            <div className="user-badges">
              <span className="badge streak">
                🔥 连续 {stats?.user?.streak_days || 0} 天
              </span>
            </div>
          </div>
        </div>

        {/* Tab 切换 */}
        <div className="profile-tabs">
          <button 
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            📊 概览
          </button>
          <button 
            className={`tab-btn ${activeTab === 'vocabulary' ? 'active' : ''}`}
            onClick={() => setActiveTab('vocabulary')}
          >
            ⭐ 生词本 ({total})
          </button>
        </div>

        {activeTab === 'overview' ? (
          <>
            {/* 学习统计 */}
            <div className="stats-section">
              <h3>学习统计</h3>
              <div className="stats-grid">
                <div className="stat-item">
                  <span className="stat-value">{stats?.user?.total_words || 0}</span>
                  <span className="stat-label">累计学习</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{stats?.words?.masteredWords || 0}</span>
                  <span className="stat-label">已掌握</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{stats?.words?.learningWords || 0}</span>
                  <span className="stat-label">学习中</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{stats?.words?.dueWords || 0}</span>
                  <span className="stat-label">待复习</span>
                </div>
              </div>
            </div>

            {/* 功能菜单 */}
            <div className="menu-section">
              <h3>功能</h3>
              <div className="menu-list">
                <Link to="/learning" className="menu-item">
                  <span className="menu-icon">📚</span>
                  <span className="menu-label">开始学习</span>
                  <span className="menu-arrow">→</span>
                </Link>
                <Link to="/review" className="menu-item">
                  <span className="menu-icon">🔄</span>
                  <span className="menu-label">复习中心</span>
                  <span className="menu-arrow">→</span>
                </Link>
                <Link to="/quiz" className="menu-item">
                  <span className="menu-icon">📝</span>
                  <span className="menu-label">测验中心</span>
                  <span className="menu-arrow">→</span>
                </Link>
                <button 
                  className="menu-item"
                  onClick={() => setActiveTab('vocabulary')}
                >
                  <span className="menu-icon">⭐</span>
                  <span className="menu-label">生词本</span>
                  <span className="menu-badge">{total}词</span>
                </button>
                <Link to="/achievements" className="menu-item">
                  <span className="menu-icon">🏆</span>
                  <span className="menu-label">成就徽章</span>
                  <span className="menu-arrow">→</span>
                </Link>
                <Link to="/leaderboard" className="menu-item">
                  <span className="menu-icon">🏅</span>
                  <span className="menu-label">排行榜</span>
                  <span className="menu-arrow">→</span>
                </Link>
              </div>
            </div>

            {/* 设置菜单 */}
            <div className="menu-section">
              <h3>设置</h3>
              <div className="menu-list">
                <Link to="/settings/reminder" className="menu-item">
                  <span className="menu-icon">🔔</span>
                  <span className="menu-label">学习提醒</span>
                  <span className="menu-arrow">→</span>
                </Link>
                <div className="menu-item disabled">
                  <span className="menu-icon">🔊</span>
                  <span className="menu-label">发音设置</span>
                  <span className="menu-badge">即将上线</span>
                </div>
                <div className="menu-item disabled">
                  <span className="menu-icon">🌙</span>
                  <span className="menu-label">主题设置</span>
                  <span className="menu-badge">即将上线</span>
                </div>
              </div>
            </div>

            {/* 退出登录 */}
            <button 
              className="logout-btn"
              onClick={() => setShowLogoutConfirm(true)}
            >
              <span className="logout-icon">🚪</span>
              <span>退出登录</span>
            </button>
          </>
        ) : (
          /* 生词本 */
          <div className="vocabulary-book-section">
            <div className="vocab-header">
              <h3>⭐ 我的生词本</h3>
              <span className="vocab-count">共 {total} 个单词</span>
            </div>

            {isLoading ? (
              <div className="vocab-loading">
                <div className="spinner"></div>
                <p>加载中...</p>
              </div>
            ) : items.length === 0 ? (
              <div className="vocab-empty">
                <div className="empty-icon">📖</div>
                <p>生词本还是空的</p>
                <p className="empty-hint">学习时点击 ☆ 收藏单词到这里</p>
                <Link to="/learning" className="btn-start-learning">
                  开始学习
                </Link>
              </div>
            ) : (
              <>
                <div className="vocab-actions">
                  <Link to="/review" className="btn-start-review">
                    📚 开始复习生词
                  </Link>
                </div>
                <div className="vocab-list">
                {items.map((item) => (
                  <div key={item.id} className="vocab-item">
                    <div className="vocab-word-info">
                      <div className="vocab-word-header">
                        <span className="vocab-word">{item.word}</span>
                        <span className="vocab-phonetic">{item.phonetic}</span>
                        <span className="vocab-pos">{item.part_of_speech}</span>
                      </div>
                      <p className="vocab-definition">{item.definition}</p>
                      {item.note && (
                        <p className="vocab-note">📝 {item.note}</p>
                      )}
                    </div>
                    <button
                      className="btn-remove-vocab"
                      onClick={() => handleRemoveWord(item.word_id)}
                      disabled={removingWordId === item.word_id}
                    >
                      {removingWordId === item.word_id ? '...' : '×'}
                    </button>
                  </div>
                ))}
              </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* 删除确认弹窗 */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>确认删除？</h3>
            <p>该单词将从生词本中移除</p>
            <div className="modal-actions">
              <button 
                className="btn-cancel"
                onClick={() => setShowDeleteConfirm(false)}
              >
                取消
              </button>
              <button 
                className="btn-confirm"
                onClick={confirmRemoveWord}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 退出确认弹窗 */}
      {showLogoutConfirm && (
        <div className="modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>确认退出？</h3>
            <p>退出后需要重新登录</p>
            <div className="modal-actions">
              <button 
                className="btn-cancel"
                onClick={() => setShowLogoutConfirm(false)}
              >
                取消
              </button>
              <button 
                className="btn-confirm"
                onClick={handleLogout}
              >
                确认退出
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
