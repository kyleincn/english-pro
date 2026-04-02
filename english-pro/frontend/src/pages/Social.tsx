/**
 * 社交首页
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSocialStore } from '../stores/socialStore';
import './Social.css';

const Social: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    friends,
    friendStats,
    activeChallenges,
    myGroups,
    activities,
    fetchFriends,
    fetchFriendStats,
    fetchActiveChallenges,
    fetchMyGroups,
    fetchActivities,
    isLoading,
  } = useSocialStore();
  
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });
  
  useEffect(() => {
    fetchFriends();
    fetchFriendStats();
    fetchActiveChallenges();
    fetchMyGroups();
    fetchActivities();
  }, []);
  
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 6) return '凌晨好';
    if (hour < 9) return '早上好';
    if (hour < 12) return '上午好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    if (hour < 22) return '晚上好';
    return '夜深了';
  };
  
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };
  
  const handleCreateInviteCode = async () => {
    try {
      const code = await useSocialStore.getState().createInviteCode();
      setInviteCode(code);
      showToast('邀请码已生成！');
    } catch {
      showToast('生成邀请码失败', 'error');
    }
  };
  
  const handleUseInviteCode = async () => {
    if (!joinCode.trim()) {
      showToast('请输入邀请码', 'error');
      return;
    }
    try {
      await useSocialStore.getState().useInviteCode(joinCode);
      setJoinCode('');
      setShowAddFriend(false);
      showToast('添加好友成功！');
    } catch {
      showToast('邀请码无效或已过期', 'error');
    }
  };
  
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'study': return '📚';
      case 'challenge': return '⚔️';
      case 'group': return '👨‍👩‍👧‍👦';
      case 'streak': return '🔥';
      case 'achievement': return '🏆';
      default: return '📌';
    }
  };
  
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diff < 60) return '刚刚';
    if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
    return `${Math.floor(diff / 86400)}天前`;
  };
  
  return (
    <div className="app-container">
      {/* 顶部导航 */}
      <header className="top-nav">
        <h1 className="nav-title">📱 社交</h1>
        <button className="nav-settings" aria-label="社交设置" onClick={() => navigate('/settings/privacy')}>
          <span>⚙️</span>
        </button>
      </header>

      {/* 主内容区 */}
      <main className="main-content">
        {/* 个性化问候卡片 */}
        <section className="greeting-card">
          <h2 className="greeting-text">👋 {getGreeting()}，{user?.username || '同学'}！</h2>
          <p className="greeting-subtitle">
            今日挑战：{activeChallenges.length > 0 ? (
              <>还有 <span className="highlight">{activeChallenges.length}</span> 个挑战进行中 💪</>
            ) : (
              <>今日挑战：暂无进行中的挑战 🎯</>
            )}
          </p>
        </section>

        {/* 统计卡片区 */}
        <section className="stats-grid">
          <div className="stat-card friends-card" onClick={() => navigate('/friends')}>
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <span className="stat-value">{friendStats?.friendCount || friends.length}</span>
              <span className="stat-label">好友</span>
            </div>
            <button className="stat-action">查看</button>
          </div>

          <div className="stat-card challenge-card" onClick={() => navigate('/challenges')}>
            <div className="stat-icon">⚔️</div>
            <div className="stat-info">
              <span className="stat-value">{activeChallenges.length}</span>
              <span className="stat-label">进行中</span>
            </div>
            <button className="stat-action">查看</button>
          </div>

          <div className="stat-card group-card" onClick={() => navigate('/groups')}>
            <div className="stat-icon">👨‍👩‍👧‍👦</div>
            <div className="stat-info">
              <span className="stat-value">{myGroups.length}</span>
              <span className="stat-label">小组</span>
            </div>
            <button className="stat-action">查看</button>
          </div>
        </section>

        {/* 今日动态 */}
        <section className="feed-section">
          <h3 className="section-title">
            <span className="title-icon">🔥</span>
            今日动态
          </h3>

          <div className="feed-list">
            {isLoading ? (
              <div className="loading-placeholder">加载中...</div>
            ) : activities.length === 0 ? (
              <div className="empty-placeholder">
                <p>暂无动态</p>
                <p className="hint">开始学习后，这里将显示你的动态</p>
              </div>
            ) : (
              activities.slice(0, 5).map((activity) => (
                <article key={activity.id} className={`feed-item ${activity.activity_type}-feed`}>
                  <div className="feed-avatar">{getActivityIcon(activity.activity_type)}</div>
                  <div className="feed-content">
                    <p className="feed-text">
                      <span className="feed-user">{activity.username}</span>
                      <span className="feed-action"> {activity.activity_text.replace(activity.username, '')}</span>
                    </p>
                    <span className="feed-time">{formatTime(activity.created_at)}</span>
                  </div>
                  {activity.is_unread && <span className="unread-dot" />}
                </article>
              ))
            )}
          </div>
        </section>

        {/* 快速入口 */}
        <section className="quick-actions">
          <h3 className="section-title">
            <span className="title-icon">⚡</span>
            快速入口
          </h3>

          <div className="action-buttons">
            <button className="action-btn challenge-btn" onClick={() => setShowChallenge(true)}>
              <span className="action-icon">⚔️</span>
              <span className="action-text">发起挑战</span>
            </button>

            <button className="action-btn add-friend-btn" onClick={() => setShowAddFriend(true)}>
              <span className="action-icon">👤</span>
              <span className="action-text">添加好友</span>
            </button>

            <button className="action-btn join-group-btn" onClick={() => setShowJoinGroup(true)}>
              <span className="action-icon">👨‍👩‍👧‍👦</span>
              <span className="action-text">加入小组</span>
            </button>
          </div>
        </section>
      </main>

      {/* 底部导航 */}
      <nav className="bottom-nav">
        <Link to="/dashboard" className="nav-item">
          <span className="nav-icon">🏠</span>
          <span className="nav-label">首页</span>
        </Link>
        <Link to="/social" className="nav-item active">
          <span className="nav-icon">📱</span>
          <span className="nav-label">社交</span>
        </Link>
        <Link to="/challenges" className="nav-item">
          <span className="nav-icon">⚔️</span>
          <span className="nav-label">挑战</span>
        </Link>
        <Link to="/profile" className="nav-item">
          <span className="nav-icon">👤</span>
          <span className="nav-label">我的</span>
        </Link>
      </nav>

      {/* Toast 提示 */}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type}`}>
        {toast.message}
      </div>

      {/* 添加好友弹窗 */}
      {showAddFriend && (
        <div className="modal-overlay" onClick={() => setShowAddFriend(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">👤 添加好友</h3>
            <div className="modal-tabs">
              <button className="modal-tab active">使用邀请码</button>
            </div>
            <div className="modal-body">
              <p className="input-label">邀请码格式：INV-XXXX-XXXX</p>
              <input
                type="text"
                className="modal-input"
                placeholder="输入好友的邀请码"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={14}
              />
              {inviteCode && (
                <div className="invite-code-display">
                  <p>你的邀请码：</p>
                  <span className="code">{inviteCode}</span>
                  <button className="copy-btn" onClick={() => navigator.clipboard.writeText(inviteCode)}>
                    复制
                  </button>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowAddFriend(false)}>取消</button>
              <button className="primary-btn" onClick={handleUseInviteCode}>添加</button>
            </div>
          </div>
        </div>
      )}

      {/* 发起挑战弹窗 */}
      {showChallenge && (
        <div className="modal-overlay" onClick={() => setShowChallenge(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">⚔️ 发起挑战</h3>
            <div className="modal-body">
              <p className="modal-text">选择一个挑战类型：</p>
              <div className="challenge-options">
                <button className="option-card" onClick={() => { navigate('/challenges'); setShowChallenge(false); }}>
                  <span className="option-icon">📅</span>
                  <span className="option-name">日挑战</span>
                  <span className="option-desc">50词/天</span>
                </button>
                <button className="option-card" onClick={() => { navigate('/challenges'); setShowChallenge(false); }}>
                  <span className="option-icon">📆</span>
                  <span className="option-name">周挑战</span>
                  <span className="option-desc">300词/周</span>
                </button>
              </div>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowChallenge(false)}>取消</button>
            </div>
          </div>
        </div>
      )}

      {/* 加入小组弹窗 */}
      {showJoinGroup && (
        <div className="modal-overlay" onClick={() => setShowJoinGroup(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">👨‍👩‍👧‍👦 加入小组</h3>
            <div className="modal-body">
              <p className="input-label">邀请码格式：ENGP-XXXX-XXXX</p>
              <input
                type="text"
                className="modal-input"
                placeholder="输入小组邀请码"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              />
              <p className="hint">或从 <Link to="/groups">小组列表</Link> 中申请加入</p>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowJoinGroup(false)}>取消</button>
              <button className="primary-btn" onClick={async () => {
                try {
                  await useSocialStore.getState().joinGroupByCode(joinCode);
                  setShowJoinGroup(false);
                  showToast('加入小组成功！');
                } catch {
                  showToast('加入失败，请检查邀请码', 'error');
                }
              }}>加入</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Social;
