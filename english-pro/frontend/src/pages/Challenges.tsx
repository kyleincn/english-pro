/**
 * 挑战首页
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSocialStore } from '../stores/socialStore';
import './Challenges.css';

type TabType = 'pending' | 'active' | 'history';

const Challenges: React.FC = () => {
  const navigate = useNavigate();
  const {
    challenges,
    pendingChallenges,
    activeChallenges,
    challengeStats,
    fetchChallenges,
    fetchPendingChallenges,
    fetchActiveChallenges,
    fetchChallengeStats,
    acceptChallenge,
    declineChallenge,
    cancelChallenge,
    isLoading,
  } = useSocialStore();
  
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });
  
  useEffect(() => {
    fetchChallenges();
    fetchPendingChallenges();
    fetchActiveChallenges();
    fetchChallengeStats();
  }, []);
  
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };
  
  const handleAccept = async (challengeId: number) => {
    try {
      await acceptChallenge(challengeId);
      showToast('已接受挑战！');
    } catch {
      showToast('操作失败', 'error');
    }
  };
  
  const handleDecline = async (challengeId: number) => {
    try {
      await declineChallenge(challengeId);
      showToast('已拒绝');
    } catch {
      showToast('操作失败', 'error');
    }
  };
  
  const handleCancel = async (challengeId: number) => {
    if (window.confirm('确定要取消挑战吗？')) {
      try {
        await cancelChallenge(challengeId);
        showToast('已取消');
      } catch {
        showToast('操作失败', 'error');
      }
    }
  };
  
  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: '待接受',
      active: '进行中',
      completed: '已完成',
      cancelled: '已取消',
      declined: '已拒绝',
      expired: '已过期',
    };
    return labels[status] || status;
  };
  
  const getStatusClass = (status: string) => {
    const classes: Record<string, string> = {
      pending: 'status-pending',
      active: 'status-active',
      completed: 'status-completed',
      cancelled: 'status-cancelled',
      declined: 'status-declined',
      expired: 'status-expired',
    };
    return classes[status] || '';
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };
  
  const currentChallenges = activeTab === 'pending' ? pendingChallenges
    : activeTab === 'active' ? activeChallenges
    : challenges.filter((c) => ['completed', 'cancelled', 'declined', 'expired'].includes(c.status));
  
  return (
    <div className="app-container">
      {/* 顶部导航 */}
      <header className="top-nav">
        <Link to="/social" className="back-btn">
          <span>←</span>
        </Link>
        <h1 className="nav-title">⚔️ 挑战</h1>
        <button className="action-btn" onClick={() => navigate('/friends')}>
          <span>➕</span>
        </button>
      </header>

      {/* 统计卡片 */}
      {challengeStats && (
        <section className="stats-section">
          <div className="stats-row">
            <div className="stat-item">
              <span className="stat-value win">{challengeStats.wins}</span>
              <span className="stat-label">胜</span>
            </div>
            <div className="stat-item">
              <span className="stat-value lose">{challengeStats.losses}</span>
              <span className="stat-label">负</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{challengeStats.currentStreak}</span>
              <span className="stat-label">连胜</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{challengeStats.maxStreak}</span>
              <span className="stat-label">最高连胜</span>
            </div>
          </div>
        </section>
      )}

      {/* Tab 栏 */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          待处理
          {pendingChallenges.length > 0 && <span className="badge">{pendingChallenges.length}</span>}
        </button>
        <button
          className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          进行中
          {activeChallenges.length > 0 && <span className="badge">{activeChallenges.length}</span>}
        </button>
        <button
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          历史
        </button>
      </div>

      {/* 挑战列表 */}
      <main className="main-content">
        {isLoading ? (
          <div className="loading-placeholder">加载中...</div>
        ) : currentChallenges.length === 0 ? (
          <div className="empty-placeholder">
            <p>暂无挑战</p>
            <p className="hint">向好友发起挑战，开始学习竞赛吧！</p>
          </div>
        ) : (
          <div className="challenge-list">
            {currentChallenges.map((challenge) => (
              <article key={challenge.id} className="challenge-card">
                <div className="challenge-header">
                  <div className="challenge-type">
                    <span className="type-icon">
                      {challenge.period_type === 'daily' ? '📅' : '📆'}
                    </span>
                    <span className="type-label">
                      {challenge.period_type === 'daily' ? '日挑战' : '周挑战'}
                    </span>
                  </div>
                  <span className={`challenge-status ${getStatusClass(challenge.status)}`}>
                    {getStatusLabel(challenge.status)}
                  </span>
                </div>

                <div className="challenge-content">
                  <div className="player challenger">
                    <span className="player-name">
                      {challenge.challenger?.username || '你'}
                    </span>
                    <span className="player-progress">
                      {challenge.challenger_progress || 0}/{challenge.goal} 词
                    </span>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            ((challenge.challenger_progress || 0) / challenge.goal) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="vs-divider">
                    <span className="vs-text">VS</span>
                  </div>

                  <div className="player challenged">
                    <span className="player-name">
                      {challenge.challenged?.username || '对手'}
                    </span>
                    <span className="player-progress">
                      {challenge.challenged_progress || 0}/{challenge.goal} 词
                    </span>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            ((challenge.challenged_progress || 0) / challenge.goal) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="challenge-footer">
                  <span className="challenge-date">
                    {formatDate(challenge.created_at)}
                  </span>
                  <span className="reward">
                    🏆 +{challenge.reward_xp} XP
                  </span>
                </div>

                {/* 操作按钮 */}
                {challenge.status === 'pending' && (
                  <div className="challenge-actions">
                    <button
                      className="action-btn accept"
                      onClick={() => handleAccept(challenge.id)}
                    >
                      接受
                    </button>
                    <button
                      className="action-btn decline"
                      onClick={() => handleDecline(challenge.id)}
                    >
                      拒绝
                    </button>
                  </div>
                )}

                {challenge.status === 'active' && (
                  <div className="challenge-actions">
                    <button
                      className="action-btn view"
                      onClick={() => navigate(`/challenges/${challenge.id}/result`)}
                    >
                      查看详情
                    </button>
                    {challenge.challenger_id === 1 && ( // TODO: 替换为当前用户ID
                      <button
                        className="action-btn cancel"
                        onClick={() => handleCancel(challenge.id)}
                      >
                        取消
                      </button>
                    )}
                  </div>
                )}

                {['completed', 'cancelled', 'declined', 'expired'].includes(challenge.status) && (
                  <div className="challenge-actions">
                    <button
                      className="action-btn view"
                      onClick={() => navigate(`/challenges/${challenge.id}/result`)}
                    >
                      查看结果
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>

      {/* 底部导航 */}
      <nav className="bottom-nav">
        <Link to="/dashboard" className="nav-item">
          <span className="nav-icon">🏠</span>
          <span className="nav-label">首页</span>
        </Link>
        <Link to="/social" className="nav-item">
          <span className="nav-icon">📱</span>
          <span className="nav-label">社交</span>
        </Link>
        <Link to="/challenges" className="nav-item active">
          <span className="nav-icon">⚔️</span>
          <span className="nav-label">挑战</span>
        </Link>
        <Link to="/profile" className="nav-item">
          <span className="nav-icon">👤</span>
          <span className="nav-label">我的</span>
        </Link>
      </nav>

      {/* Toast */}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type}`}>
        {toast.message}
      </div>
    </div>
  );
};

export default Challenges;
