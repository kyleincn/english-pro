/**
 * 小组列表页面
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSocialStore } from '../stores/socialStore';
import './Groups.css';

type TabType = 'my' | 'discover';

const Groups: React.FC = () => {
  const navigate = useNavigate();
  const {
    myGroups,
    publicGroups,
    fetchMyGroups,
    fetchPublicGroups,
    joinGroupByCode,
    isLoading,
  } = useSocialStore();
  
  const [activeTab, setActiveTab] = useState<TabType>('my');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    goalTarget: 1000,
    visibility: 'public' as 'public' | 'private',
  });
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });
  
  useEffect(() => {
    fetchMyGroups();
    fetchPublicGroups();
  }, []);
  
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };
  
  const handleJoinByCode = async () => {
    if (!joinCode.trim()) {
      showToast('请输入邀请码', 'error');
      return;
    }
    try {
      await joinGroupByCode(joinCode);
      setShowJoinModal(false);
      setJoinCode('');
      showToast('加入成功！');
    } catch {
      showToast('加入失败，邀请码无效', 'error');
    }
  };
  
  const handleCreateGroup = async () => {
    if (!createForm.name.trim()) {
      showToast('请输入小组名称', 'error');
      return;
    }
    try {
      await useSocialStore.getState().createGroup({
        name: createForm.name,
        description: createForm.description,
        goalType: 'words',
        goalTarget: createForm.goalTarget,
        visibility: createForm.visibility,
      });
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', goalTarget: 1000, visibility: 'public' });
      showToast('小组创建成功！');
    } catch {
      showToast('创建失败', 'error');
    }
  };
  
  const getGoalStatusLabel = (status?: string) => {
    const labels: Record<string, string> = {
      pending: '未开始',
      active: '进行中',
      achieved: '已达成',
      failed: '未达成',
    };
    return labels[status || 'pending'] || '未开始';
  };
  
  const getGoalStatusClass = (status?: string) => {
    const classes: Record<string, string> = {
      pending: 'status-pending',
      active: 'status-active',
      achieved: 'status-achieved',
      failed: 'status-failed',
    };
    return classes[status || 'pending'] || 'status-pending';
  };
  
  return (
    <div className="app-container">
      {/* 顶部导航 */}
      <header className="top-nav">
        <Link to="/social" className="back-btn">
          <span>←</span>
        </Link>
        <h1 className="nav-title">👨‍👩‍👧‍👦 学习小组</h1>
        <button className="add-btn" onClick={() => setShowCreateModal(true)}>
          <span>➕</span>
        </button>
      </header>

      {/* Tab 栏 */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'my' ? 'active' : ''}`}
          onClick={() => setActiveTab('my')}
        >
          我的小组
          {myGroups.length > 0 && <span className="badge">{myGroups.length}</span>}
        </button>
        <button
          className={`tab-btn ${activeTab === 'discover' ? 'active' : ''}`}
          onClick={() => setActiveTab('discover')}
        >
          发现小组
        </button>
      </div>

      {/* 主内容区 */}
      <main className="main-content">
        {isLoading ? (
          <div className="loading-placeholder">加载中...</div>
        ) : activeTab === 'my' ? (
          <>
            {myGroups.length === 0 ? (
              <div className="empty-placeholder">
                <p>你还没有加入任何小组</p>
                <p className="hint">加入或创建一个学习小组，和伙伴一起进步！</p>
                <button className="empty-action" onClick={() => setActiveTab('discover')}>
                  发现小组
                </button>
              </div>
            ) : (
              <div className="group-list">
                {myGroups.map((group) => (
                  <article
                    key={group.id}
                    className="group-card"
                    onClick={() => navigate(`/groups/${group.id}`)}
                  >
                    <div className="group-header">
                      <h3 className="group-name">{group.name}</h3>
                      <span className={`goal-status ${getGoalStatusClass(group.goal_status)}`}>
                        {getGoalStatusLabel(group.goal_status)}
                      </span>
                    </div>
                    
                    {group.description && (
                      <p className="group-desc">{group.description}</p>
                    )}
                    
                    <div className="group-stats">
                      <div className="stat-item">
                        <span className="stat-icon">👥</span>
                        <span className="stat-value">{group.member_count}</span>
                        <span className="stat-label}>人</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-icon">🎯</span>
                        <span className="stat-value">{group.goal_target}</span>
                        <span className="stat-label}>目标词数</span>
                      </div>
                    </div>
                    
                    {group.progress !== undefined && (
                      <div className="group-progress">
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{ width: `${Math.min(100, group.progress)}%` }}
                          />
                        </div>
                        <span className="progress-text">{group.progress}%</span>
                      </div>
                    )}
                    
                    <div className="group-footer">
                      <span className="invite-code">
                        邀请码：{group.invite_code}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
            
            <button className="join-by-code-btn" onClick={() => setShowJoinModal(true)}>
              🔗 通过邀请码加入
            </button>
          </>
        ) : (
          <>
            {publicGroups.length === 0 ? (
              <div className="empty-placeholder">
                <p>暂无公开小组</p>
              </div>
            ) : (
              <div className="group-list">
                {publicGroups.map((group) => (
                  <article
                    key={group.id}
                    className="group-card"
                    onClick={() => navigate(`/groups/${group.id}`)}
                  >
                    <div className="group-header">
                      <h3 className="group-name">{group.name}</h3>
                      <span className="visibility-badge">
                        {group.visibility === 'public' ? '🌐 公开' : '🔒 私密'}
                      </span>
                    </div>
                    
                    {group.description && (
                      <p className="group-desc">{group.description}</p>
                    )}
                    
                    <div className="group-stats">
                      <div className="stat-item">
                        <span className="stat-icon">👥</span>
                        <span className="stat-value">{group.member_count}</span>
                        <span className="stat-label}>人</span>
                      </div>
                    </div>
                    
                    <button
                      className="join-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        // TODO: 申请加入
                        showToast('已提交加入申请');
                      }}
                    >
                      申请加入
                    </button>
                  </article>
                ))}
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

      {/* 邀请码加入弹窗 */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">🔗 通过邀请码加入</h3>
            <div className="modal-body">
              <input
                type="text"
                className="modal-input"
                placeholder="输入邀请码 (ENGP-XXXX-XXXX)"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              />
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowJoinModal(false)}>
                取消
              </button>
              <button className="primary-btn" onClick={handleJoinByCode}>
                加入
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 创建小组弹窗 */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">➕ 创建学习小组</h3>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">小组名称</label>
                <input
                  type="text"
                  className="modal-input"
                  placeholder="给自己的小组起个名字"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">小组简介</label>
                <textarea
                  className="modal-textarea"
                  placeholder="介绍一下你们的小组"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">目标词数</label>
                <input
                  type="number"
                  className="modal-input"
                  placeholder="1000"
                  value={createForm.goalTarget}
                  onChange={(e) => setCreateForm({ ...createForm, goalTarget: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">可见性</label>
                <div className="radio-group">
                  <label className="radio-item">
                    <input
                      type="radio"
                      name="visibility"
                      value="public"
                      checked={createForm.visibility === 'public'}
                      onChange={() => setCreateForm({ ...createForm, visibility: 'public' })}
                    />
                    <span>🌐 公开</span>
                  </label>
                  <label className="radio-item">
                    <input
                      type="radio"
                      name="visibility"
                      value="private"
                      checked={createForm.visibility === 'private'}
                      onChange={() => setCreateForm({ ...createForm, visibility: 'private' })}
                    />
                    <span>🔒 私密</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowCreateModal(false)}>
                取消
              </button>
              <button className="primary-btn" onClick={handleCreateGroup}>
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Groups;
