import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDashboardStore } from '../stores/dashboardStore';
import { useAuthStore } from '../stores/authStore';
import { useAchievementsStore } from '../stores/achievementsStore';
import './Dashboard.css';

export default function Dashboard() {
  const { user, isGuest } = useAuthStore();
  const { stats, calendar, isLoading, error, fetchStats, fetchCalendar, clearError } = useDashboardStore();
  const { unlockedCount, totalCount, recentBadges } = useAchievementsStore();
  const [localError, setLocalError] = useState<string | null>(null);
  const [showGuestBanner, setShowGuestBanner] = useState(() => {
    // 使用 localStorage 持久化 banner 关闭状态
    if (isGuest) {
      return localStorage.getItem('guestBannerClosed') !== 'true';
    }
    return false;
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        await Promise.all([fetchStats(), fetchCalendar()]);
      } catch (err: any) {
        console.error('Dashboard data load error:', err);
        setLocalError(err.message || '加载数据失败');
      }
    };
    loadData();
  }, [fetchStats, fetchCalendar]);

  // 计算掌握度百分比
  const getMasteryPercentage = () => {
    if (!stats?.words) return 0;
    const total = stats.words.totalWords || 1;
    return Math.round((stats.words.masteredWords / total) * 100);
  };

  // 生成日历数据
  const generateCalendar = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    
    const studyDates = new Set(calendar?.data.map(d => new Date(d.date).getDate()) || []);
    
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    
    return { days, studyDates, year, month };
  };

  const { days, studyDates } = generateCalendar();

  // 显示错误提示
  const displayError = error || localError;

  if (isLoading && !stats) {
    return (
      <div className="dashboard-page">
        <div className="loading-container">
          <div className="loading-spinner">📚</div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* 顶部导航 */}
      <nav className="top-nav">
        <div className="nav-brand">
          <span className="logo">📚</span>
          <span className="brand-name">英进阶</span>
        </div>
        <div className="nav-links">
          <Link to="/dashboard" className="nav-link active">首页</Link>
          <Link to="/learning" className="nav-link">学习</Link>
          <Link to="/review" className="nav-link">复习</Link>
          <Link to="/profile" className="nav-link">我的</Link>
        </div>
        <div className="nav-user">
          <span className="username">{user?.username || '用户'}</span>
          <div className="avatar">{(user?.username?.[0] || 'U').toUpperCase()}</div>
        </div>
      </nav>

      <div className="dashboard-content">
        {/* 游客模式提示 */}
        {showGuestBanner && (
          <div className="guest-banner">
            <span>👋 您正在使用游客模式，部分功能受限。注册账号可同步学习进度！</span>
            <div className="guest-banner-actions">
              <Link to="/login" className="guest-register-btn">立即注册</Link>
              <button onClick={() => {
                localStorage.setItem('guestBannerClosed', 'true');
                setShowGuestBanner(false);
              }}>×</button>
            </div>
          </div>
        )}

        {/* 错误提示 */}
        {displayError && (
          <div className="error-banner">
            <span>⚠️ {displayError}</span>
            <button onClick={() => { clearError(); setLocalError(null); }}>×</button>
          </div>
        )}

        {/* 欢迎区域 */}
        <div className="welcome-section">
          <h1>欢迎回来，{user?.username || '用户'}！👋</h1>
          <p className="streak-badge">
            🔥 连续学习 {stats?.user?.streak_days || 0} 天
          </p>
        </div>

        {/* 快速操作卡片 */}
        <div className="quick-actions">
          <Link to="/learning" className="action-card study">
            <div className="action-icon">📚</div>
            <div className="action-info">
              <h3>今日待学</h3>
              <p className="action-count">{stats?.today?.studied || 0} / 20 词</p>
            </div>
            <button className="action-btn">开始学习 →</button>
          </Link>

          <Link to="/review" className="action-card review">
            <div className="action-icon">🔄</div>
            <div className="action-info">
              <h3>今日待复习</h3>
              <p className="action-count">{stats?.words?.dueWords || 0} 词</p>
            </div>
            <button className="action-btn">去复习 →</button>
          </Link>
        </div>

        {/* 统计区域 */}
        <div className="stats-section">
          <h2>学习进度</h2>
          
          {/* 掌握度进度条 */}
          <div className="mastery-progress">
            <div className="progress-header">
              <span>词汇掌握度</span>
              <span className="progress-percent">{getMasteryPercentage()}%</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${getMasteryPercentage()}%` }}
              />
            </div>
            <div className="progress-stats">
              <span className="stat-item">
                <span className="dot mastered" /> 已掌握: {stats?.words?.masteredWords || 0}
              </span>
              <span className="stat-item">
                <span className="dot learning" /> 学习中: {stats?.words?.learningWords || 0}
              </span>
              <span className="stat-item">
                <span className="dot new" /> 未学: {stats?.words?.newWords || 0}
              </span>
            </div>
          </div>

          {/* 统计卡片 */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📖</div>
              <div className="stat-value">{stats?.user?.total_words || 0}</div>
              <div className="stat-label">累计学习</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📅</div>
              <div className="stat-value">{stats?.words?.totalWords || 0}</div>
              <div className="stat-label">已学词汇</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-value">{stats?.today?.reviewed || 0}</div>
              <div className="stat-label">今日复习</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🏆</div>
              <div className="stat-value">{stats?.user?.streak_days || 0}</div>
              <div className="stat-label">连续天数</div>
            </div>
          </div>
        </div>

        {/* 成就徽章 */}
        {recentBadges.length > 0 && (
          <div className="badges-section">
            <div className="badges-header">
              <h2>🏆 成就徽章</h2>
              <Link to="/achievements" className="view-all">查看全部 →</Link>
            </div>
            <div className="badges-grid">
              {recentBadges.slice(0, 4).map((badgeId, index) => {
                // 获取徽章配置
                const { BADGES_CONFIG } = require('../stores/achievementsStore');
                const badge = BADGES_CONFIG[badgeId];
                if (!badge) return null;
                return (
                  <div key={badgeId} className="badge-item-mini">
                    <span className="badge-icon-mini">{badge.icon}</span>
                    <span className="badge-name-mini">{badge.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 学习日历 */}
        <div className="calendar-section">
          <div className="section-header">
            <h2>学习日历</h2>
            <Link to="/calendar" className="view-all">查看全部 →</Link>
          </div>
          <div className="calendar">
            <div className="calendar-header">
              <span>日</span>
              <span>一</span>
              <span>二</span>
              <span>三</span>
              <span>四</span>
              <span>五</span>
              <span>六</span>
            </div>
            <div className="calendar-body">
              {days.map((day, index) => (
                <div 
                  key={index} 
                  className={`calendar-day ${day && studyDates.has(day) ? 'studied' : ''} ${
                    day === new Date().getDate() ? 'today' : ''
                  }`}
                >
                  {day || ''}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
