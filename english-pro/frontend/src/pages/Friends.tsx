/**
 * 好友列表页面
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSocialStore } from '../stores/socialStore';
import './Friends.css';

const Friends: React.FC = () => {
  const navigate = useNavigate();
  const {
    friends,
    friendRequests,
    fetchFriends,
    fetchFriendRequests,
    removeFriend,
    blockUser,
    acceptFriendRequest,
    rejectFriendRequest,
    isLoading,
  } = useSocialStore();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'list' | 'requests'>('list');
  const [showChallengeModal, setShowChallengeModal] = useState<number | null>(null);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });
  
  useEffect(() => {
    fetchFriends();
    fetchFriendRequests();
  }, []);
  
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };
  
  const onlineFriends = friends.filter((f) => f.last_study_date === new Date().toISOString().split('T')[0]);
  const offlineFriends = friends.filter((f) => f.last_study_date !== new Date().toISOString().split('T')[0]);
  
  const filteredFriends = friends.filter((f) =>
    f.username.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const pendingCount = friendRequests.received.length;
  
  const handleRemoveFriend = async (friendId: number) => {
    if (window.confirm('确定要删除该好友吗？')) {
      try {
        await removeFriend(friendId);
        showToast('已删除好友');
      } catch {
        showToast('删除失败', 'error');
      }
    }
  };
  
  const handleBlockUser = async (userId: number) => {
    if (window.confirm('确定要拉黑该用户吗？')) {
      try {
        await blockUser(userId);
        showToast('已拉黑用户');
      } catch {
        showToast('操作失败', 'error');
      }
    }
  };
  
  const handleAcceptRequest = async (friendshipId: number) => {
    try {
      await acceptFriendRequest(friendshipId);
      showToast('已接受好友申请');
    } catch {
      showToast('操作失败', 'error');
    }
  };
  
  const handleRejectRequest = async (friendshipId: number) => {
    try {
      await rejectFriendRequest(friendshipId);
      showToast('已拒绝');
    } catch {
      showToast('操作失败', 'error');
    }
  };
  
  return (
    <div className="app-container">
      {/* 顶部导航 */}
      <header className="top-nav">
        <Link to="/social" className="back-btn">
          <span>←</span>
        </Link>
        <h1 className="nav-title">👥 好友列表</h1>
        <Link to="/friends/add" className="add-btn">
          <span>+</span>
        </Link>
      </header>

      {/* 搜索栏 */}
      <div className="search-bar">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="搜索好友..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Tab 切换 */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'list' ? 'active' : ''}`}
          onClick={() => setActiveTab('list')}
        >
          好友列表
        </button>
        <button
          className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          申请列表
          {pendingCount > 0 && <span className="badge">{pendingCount}</span>}
        </button>
      </div>

      {/* 主内容区 */}
      <main className="main-content">
        {activeTab === 'list' ? (
          <>
            {isLoading ? (
              <div className="loading-placeholder">加载中...</div>
            ) : filteredFriends.length === 0 ? (
              <div className="empty-placeholder">
                <p>暂无好友</p>
                <p className="hint">开始添加好友，开启学习之旅吧！</p>
              </div>
            ) : (
              <>
                {/* 在线好友 */}
                {onlineFriends.length > 0 && (
                  <section className="friend-section">
                    <h2 className="section-header">
                      <span className="status-dot online"></span>
                      在线好友
                      <span className="count">({onlineFriends.length})</span>
                    </h2>

                    <div className="friend-list">
                      {onlineFriends.map((friend) => (
                        <article key={friend.id} className="friend-card">
                          <div className="friend-avatar">
                            {friend.avatar_url ? (
                              <img src={friend.avatar_url} alt={friend.username} />
                            ) : (
                              '🧑'
                            )}
                            <span className="online-indicator"></span>
                          </div>
                          <div className="friend-info">
                            <div className="friend-name-row">
                              <span className="friend-name">{friend.username}</span>
                              {friend.streak_days > 0 && (
                                <span className="streak-badge">🔥 {friend.streak_days}天</span>
                              )}
                            </div>
                            <p className="friend-status">
                              今天已学 <span className="highlight">{friend.total_words} 词</span>
                            </p>
                          </div>
                          <div className="friend-actions">
                            <button
                              className="action-btn challenge-btn"
                              title="发起挑战"
                              onClick={() => setShowChallengeModal(friend.id)}
                            >
                              ⚔️
                            </button>
                            <button
                              className="action-btn profile-btn"
                              title="查看详情"
                              onClick={() => navigate(`/profile/${friend.id}`)}
                            >
                              📊
                            </button>
                            <button
                              className="action-btn more-btn"
                              title="更多操作"
                              onClick={() => {
                                // 显示更多操作菜单
                              }}
                            >
                              ⋮
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

                {/* 离线好友 */}
                {offlineFriends.length > 0 && (
                  <section className="friend-section">
                    <h2 className="section-header">
                      <span className="status-dot offline"></span>
                      离线好友
                      <span className="count">({offlineFriends.length})</span>
                    </h2>

                    <div className="friend-list">
                      {offlineFriends.map((friend) => (
                        <article key={friend.id} className="friend-card offline">
                          <div className="friend-avatar">
                            {friend.avatar_url ? (
                              <img src={friend.avatar_url} alt={friend.username} />
                            ) : (
                              '🧑'
                            )}
                            <span className="offline-indicator"></span>
                          </div>
                          <div className="friend-info">
                            <div className="friend-name-row">
                              <span className="friend-name">{friend.username}</span>
                              {friend.streak_days > 0 && (
                                <span className="streak-badge inactive">📅 {friend.streak_days}天</span>
                              )}
                            </div>
                            <p className="friend-status last-active">
                              {friend.last_study_date ? `最后活跃：${friend.last_study_date}` : '暂未学习'}
                            </p>
                          </div>
                          <div className="friend-actions">
                            <button
                              className="action-btn challenge-btn"
                              title="发起挑战"
                              onClick={() => setShowChallengeModal(friend.id)}
                            >
                              ⚔️
                            </button>
                            <button
                              className="action-btn profile-btn"
                              title="查看详情"
                              onClick={() => navigate(`/profile/${friend.id}`)}
                            >
                              📊
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {/* 收到的申请 */}
            {friendRequests.received.length > 0 && (
              <section className="friend-section">
                <h2 className="section-header">
                  <span className="section-icon">📥</span>
                  收到的申请
                  <span className="count">({friendRequests.received.length})</span>
                </h2>

                <div className="friend-list">
                  {friendRequests.received.map((request) => (
                    <article key={request.id} className="friend-card request-card">
                      <div className="friend-avatar">
                        {request.avatar_url ? (
                          <img src={request.avatar_url} alt={request.username} />
                        ) : (
                          '🧑'
                        )}
                      </div>
                      <div className="friend-info">
                        <span className="friend-name">{request.username}</span>
                        <p className="friend-status">
                          已学 <span className="highlight">{request.total_words} 词</span> · 连续{' '}
                          <span className="highlight">{request.streak_days} 天</span>
                        </p>
                      </div>
                      <div className="request-actions">
                        <button
                          className="accept-btn"
                          onClick={() => handleAcceptRequest(request.friendship_id)}
                        >
                          接受
                        </button>
                        <button
                          className="reject-btn"
                          onClick={() => handleRejectRequest(request.friendship_id)}
                        >
                          拒绝
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 发出的申请 */}
            {friendRequests.sent.length > 0 && (
              <section className="friend-section">
                <h2 className="section-header">
                  <span className="section-icon">📤</span>
                  发出的申请
                  <span className="count">({friendRequests.sent.length})</span>
                </h2>

                <div className="friend-list">
                  {friendRequests.sent.map((request) => (
                    <article key={request.id} className="friend-card sent-card">
                      <div className="friend-avatar">
                        {request.avatar_url ? (
                          <img src={request.avatar_url} alt={request.username} />
                        ) : (
                          '🧑'
                        )}
                      </div>
                      <div className="friend-info">
                        <span className="friend-name">{request.username}</span>
                        <p className="friend-status pending">等待对方确认...</p>
                      </div>
                      <button className="cancel-btn" onClick={() => handleRejectRequest(request.friendship_id)}>
                        取消
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {friendRequests.received.length === 0 && friendRequests.sent.length === 0 && (
              <div className="empty-placeholder">
                <p>暂无好友申请</p>
              </div>
            )}
          </>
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
        <Link to="/challenges" className="nav-item">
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

      {/* 挑战确认弹窗 */}
      {showChallengeModal !== null && (
        <div className="modal-overlay" onClick={() => setShowChallengeModal(null)}>
          <div className="modal challenge-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">⚔️ 发起挑战</h3>
            <p className="modal-text">
              向 <strong>{friends.find((f) => f.id === showChallengeModal)?.username}</strong> 发起挑战？
            </p>
            <div className="challenge-options">
              <button
                className="option-btn"
                onClick={() => {
                  // TODO: 发起日挑战
                  setShowChallengeModal(null);
                  showToast('日挑战已发起！');
                }}
              >
                <span className="option-icon">📅</span>
                <span className="option-name">日挑战</span>
                <span className="option-desc">50词/天</span>
              </button>
              <button
                className="option-btn"
                onClick={() => {
                  // TODO: 发起周挑战
                  setShowChallengeModal(null);
                  showToast('周挑战已发起！');
                }}
              >
                <span className="option-icon">📆</span>
                <span className="option-name">周挑战</span>
                <span className="option-desc">300词/周</span>
              </button>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowChallengeModal(null)}>
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Friends;
