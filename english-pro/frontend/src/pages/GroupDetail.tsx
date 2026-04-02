/**
 * 小组详情页面
 */
import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import * as groupService from '../services/groups';
import { useSocialStore } from '../stores/socialStore';
import './GroupDetail.css';

const GroupDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentGroup,
    groupMembers,
    fetchGroupDetail,
    fetchGroupMembers,
    checkin,
    leaveGroup,
    isLoading,
  } = useSocialStore();
  
  const [activeTab, setActiveTab] = useState<'members' | 'activities'>('members');
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });
  
  useEffect(() => {
    if (id) {
      fetchGroupDetail(parseInt(id));
      fetchGroupMembers(parseInt(id));
    }
  }, [id]);
  
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };
  
  const handleCheckin = async () => {
    if (!id) return;
    try {
      const result = await groupService.checkin(parseInt(id));
      showToast(`打卡成功！已连续 ${result.streakDays} 天`);
      fetchGroupDetail(parseInt(id));
      fetchGroupMembers(parseInt(id));
    } catch {
      showToast('打卡失败', 'error');
    }
  };
  
  const handleLeave = async () => {
    if (!id) return;
    try {
      await leaveGroup(parseInt(id));
      showToast('已退出小组');
      navigate('/groups');
    } catch {
      showToast('退出失败', 'error');
    }
  };
  
  const getRoleBadge = (role: string) => {
    const badges: Record<string, { text: string; class: string }> = {
      owner: { text: '组长', class: 'role-owner' },
      admin: { text: '管理员', class: 'role-admin' },
      member: { text: '成员', class: 'role-member' },
    };
    return badges[role] || badges.member;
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
  
  if (isLoading || !currentGroup) {
    return (
      <div className="app-container">
        <div className="loading-container">
          <div className="loading-spinner">👨‍👩‍👧‍👦</div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="app-container">
      {/* 顶部导航 */}
      <header className="top-nav">
        <button className="back-btn" onClick={() => navigate('/groups')}>
          <span>←</span>
        </button>
        <h1 className="nav-title">小组详情</h1>
        <button className="menu-btn" onClick={() => setShowLeaveConfirm(true)}>
          <span>⋯</span>
        </button>
      </header>

      {/* 小组信息 */}
      <section className="group-info">
        <div className="group-header">
          <h2 className="group-name">{currentGroup.name}</h2>
          <span className={`goal-status status-${currentGroup.goal_status || 'pending'}`}>
            {getGoalStatusLabel(currentGroup.goal_status)}
          </span>
        </div>
        
        {currentGroup.description && (
          <p className="group-desc">{currentGroup.description}</p>
        )}
        
        <div className="invite-code-section">
          <span className="invite-label">邀请码</span>
          <span className="invite-code">{currentGroup.invite_code}</span>
          <button
            className="copy-btn"
            onClick={() => {
              navigator.clipboard.writeText(currentGroup.invite_code);
              showToast('已复制邀请码');
            }}
          >
            复制
          </button>
        </div>
      </section>

      {/* 进度卡片 */}
      <section className="progress-card">
        <div className="progress-header">
          <span className="progress-label">目标进度</span>
          <span className="progress-value">
            {currentGroup.progress || 0}%
          </span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${currentGroup.progress || 0}%` }}
          />
        </div>
        <div className="progress-stats">
          <span>目标：{currentGroup.goal_target} 词</span>
          <span>成员：{currentGroup.member_count} 人</span>
        </div>
      </section>

      {/* 打卡按钮 */}
      <section className="checkin-section">
        <button className="checkin-btn" onClick={handleCheckin}>
          <span className="checkin-icon">✓</span>
          <span className="checkin-text">今日打卡</span>
        </button>
      </section>

      {/* Tab 栏 */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'members' ? 'active' : ''}`}
          onClick={() => setActiveTab('members')}
        >
          成员列表
        </button>
        <button
          className={`tab-btn ${activeTab === 'activities' ? 'active' : ''}`}
          onClick={() => setActiveTab('activities')}
        >
          小组动态
        </button>
      </div>

      {/* 成员/动态列表 */}
      <main className="main-content">
        {activeTab === 'members' ? (
          <div className="members-list">
            {groupMembers.map((member, index) => {
              const badge = getRoleBadge(member.role);
              return (
                <article key={member.id} className="member-card">
                  <div className="member-rank">
                    {index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`}
                  </div>
                  <div className="member-avatar">
                    {member.avatar_url ? (
                      <img src={member.avatar_url} alt={member.username} />
                    ) : (
                      member.username[0].toUpperCase()
                    )}
                  </div>
                  <div className="member-info">
                    <div className="member-name-row">
                      <span className="member-name">{member.username}</span>
                      <span className={`role-badge ${badge.class}`}>{badge.text}</span>
                    </div>
                    <div className="member-stats">
                      <span>贡献：{member.total_contribution} 词</span>
                      <span>本周：{member.weekly_contribution} 词</span>
                    </div>
                  </div>
                  <div className="member-streak">
                    <span className="streak-icon">🔥</span>
                    <span className="streak-value">{member.checkin_streak}</span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="activities-placeholder">
            <p>暂无动态</p>
            <p className="hint">小组成员打卡后将显示在这里</p>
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

      {/* 退出确认弹窗 */}
      {showLeaveConfirm && (
        <div className="modal-overlay" onClick={() => setShowLeaveConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">确定退出小组？</h3>
            <p className="modal-text">
              退出后你将不再收到该小组的动态和提醒。
            </p>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowLeaveConfirm(false)}>
                取消
              </button>
              <button className="danger-btn" onClick={handleLeave}>
                退出
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupDetail;
