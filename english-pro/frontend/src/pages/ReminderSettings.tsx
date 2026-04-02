import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDashboardStore } from '../stores/dashboardStore';
import './ReminderSettings.css';

// 学习提醒设置接口
interface ReminderSettings {
  dailyReminder: boolean;
  dailyTime: string; // "HH:MM"
  reviewReminder: boolean;
  reviewThreshold: number;
  streakReminder: boolean;
  streakTime: number;
}

// 默认设置
const defaultSettings: ReminderSettings = {
  dailyReminder: true,
  dailyTime: '21:00',
  reviewReminder: true,
  reviewThreshold: 10,
  streakReminder: false,
  streakTime: 2
};

// localStorage key
const STORAGE_KEY = 'reminder-settings';

export default function ReminderSettings() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { stats } = useDashboardStore();

  const [settings, setSettings] = useState<ReminderSettings>(defaultSettings);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showExitModal, setShowExitModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // 加载设置
  useEffect(() => {
    loadSettings();
  }, []);

  // 从localStorage加载设置
  const loadSettings = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSettings(JSON.parse(saved));
      }
    } catch (error) {
      console.error('加载设置失败:', error);
    }
  };

  // 保存设置到localStorage
  const saveSettings = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      showToastMessage('设置已保存');

      // 请求通知权限
      if ((settings.dailyReminder || settings.reviewReminder || settings.streakReminder) &&
          'Notification' in window) {
        Notification.requestPermission();
      }
    } catch (error) {
      console.error('保存设置失败:', error);
      showToastMessage('保存失败，请重试');
    }
  };

  // 显示Toast提示
  const showToastMessage = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 2500);
  };

  // 重置设置
  const resetSettings = () => {
    setShowResetConfirm(true);
  };

  const confirmReset = () => {
    setSettings(defaultSettings);
    showToastMessage('已恢复默认设置');
    setShowResetConfirm(false);
  };

  const cancelReset = () => {
    setShowResetConfirm(false);
  };

  // 返回上一页
  const handleBack = () => {
    navigate('/profile');
  };

  // 切换设置
  const toggleSetting = (key: keyof ReminderSettings, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  // 更新时间
  const updateTime = (field: 'hour' | 'minute', value: string) => {
    const [oldHour, oldMinute] = settings.dailyTime.split(':');
    const newTime = field === 'hour' ? `${value}:${oldMinute}` : `${oldHour}:${value}`;
    setSettings(prev => ({ ...prev, dailyTime: newTime }));
  };

  // 设置快捷时间
  const setQuickTime = (time: string) => {
    setSettings(prev => ({ ...prev, dailyTime: time }));
  };

  // 计算已开启的提醒数量
  const enabledCount = [settings.dailyReminder, settings.reviewReminder, settings.streakReminder]
    .filter(Boolean).length;

  // 当前待复习数（从stats获取）
  const pendingReviewCount = stats?.words?.dueWords || 0;

  // 计算复习进度
  const reviewProgress = Math.min(100, (pendingReviewCount / settings.reviewThreshold) * 100);
  const reviewRemaining = Math.max(0, settings.reviewThreshold - pendingReviewCount);

  return (
    <div className="reminder-settings-page">
      {/* 跳过导航链接 */}
      <a href="#main-content" className="skip-link">跳到主要内容</a>

      {/* 导航栏 */}
      <nav className="navbar" role="navigation" aria-label="主导航栏">
        <div className="nav-container">
          <div className="nav-left">
            <button className="back-btn" onClick={handleBack} aria-label="返回上一页">
              <span className="material-icons" aria-hidden="true">arrow_back</span>
              <span>返回</span>
            </button>
            <div className="logo">
              <span className="logo-icon" aria-hidden="true">🔔</span>
              <span className="logo-text">学习提醒设置</span>
            </div>
          </div>
          <div className="nav-right">
            <button className="nav-btn" onClick={saveSettings} aria-label="保存设置">
              <span className="material-icons" aria-hidden="true">save</span>
              <span>保存</span>
            </button>
          </div>
        </div>
      </nav>

      {/* 主内容区 */}
      <main className="main-content" id="main-content">
        <div className="content-wrapper">
          {/* 提醒概览卡片 */}
          <section className="overview-card" aria-label="提醒状态概览">
            <div className="overview-icon" aria-hidden="true">
              <span className="material-icons">notifications_active</span>
            </div>
            <div className="overview-info">
              <h2 className="overview-title">学习提醒</h2>
              <p className="overview-desc">定制个性化的学习提醒计划，让学习成为习惯</p>
            </div>
            <div className="overview-status">
              <span className={`status-dot ${enabledCount > 0 ? 'active' : ''}`}></span>
              <span className="status-text">
                {enabledCount > 0 ? `已开启 ${enabledCount} 项` : '未开启'}
              </span>
            </div>
          </section>

          {/* 提醒设置列表 */}
          <div className="settings-list" role="list" aria-label="提醒设置列表">
            {/* 1. 每日学习提醒 */}
            <article className="setting-card" role="listitem" aria-label="每日学习提醒设置">
              <div className="setting-header">
                <div className="setting-icon-wrapper blue">
                  <span className="material-icons" aria-hidden="true">schedule</span>
                </div>
                <div className="setting-info">
                  <h3 className="setting-title">每日学习提醒</h3>
                  <p className="setting-desc">每天固定时间提醒你学习，养成学习习惯</p>
                </div>
                <label className="toggle-switch" aria-label="每日学习提醒开关">
                  <input
                    type="checkbox"
                    checked={settings.dailyReminder}
                    onChange={(e) => toggleSetting('dailyReminder', e.target.checked)}
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>

              {settings.dailyReminder && (
                <div className="setting-detail">
                  <div className="time-picker">
                    <div className="time-picker-header">
                      <span className="material-icons" aria-hidden="true">access_time</span>
                      <span>提醒时间</span>
                    </div>
                    <div className="time-selector">
                      <div className="time-display">
                        <div className="time-input-group">
                          <label htmlFor="hour-input" className="sr-only">小时</label>
                          <input
                            type="number"
                            id="hour-input"
                            className="time-input"
                            value={settings.dailyTime.split(':')[0]}
                            min={8}
                            max={22}
                            aria-label="小时"
                            onChange={(e) => {
                              let val = parseInt(e.target.value);
                              if (isNaN(val)) val = 8;
                              val = Math.max(8, Math.min(22, val));
                              updateTime('hour', val.toString().padStart(2, '0'));
                            }}
                          />
                          <span className="time-separator">:</span>
                          <label htmlFor="minute-input" className="sr-only">分钟</label>
                          <input
                            type="number"
                            id="minute-input"
                            className="time-input"
                            value={settings.dailyTime.split(':')[1]}
                            min={0}
                            max={59}
                            aria-label="分钟"
                            onChange={(e) => {
                              let val = parseInt(e.target.value);
                              if (isNaN(val)) val = 0;
                              val = Math.max(0, Math.min(59, val));
                              updateTime('minute', val.toString().padStart(2, '0'));
                            }}
                          />
                        </div>
                        {/* 快捷时间按钮 */}
                        <div className="quick-times">
                          <button
                            className={`quick-time-btn ${settings.dailyTime === '07:00' ? 'active' : ''}`}
                            onClick={() => setQuickTime('07:00')}
                          >
                            早晨 7:00
                          </button>
                          <button
                            className={`quick-time-btn ${settings.dailyTime === '21:00' ? 'active' : ''}`}
                            onClick={() => setQuickTime('21:00')}
                          >
                            晚上 21:00
                          </button>
                          <button
                            className={`quick-time-btn ${settings.dailyTime === '12:00' ? 'active' : ''}`}
                            onClick={() => setQuickTime('12:00')}
                          >
                            午间 12:00
                          </button>
                          <button
                            className={`quick-time-btn ${settings.dailyTime === '08:30' ? 'active' : ''}`}
                            onClick={() => setQuickTime('08:30')}
                          >
                            上班 8:30
                          </button>
                        </div>
                      </div>
                      <div className="time-hint">
                        <span className="material-icons" aria-hidden="true">info</span>
                        <span>时间范围：08:00 - 22:00</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </article>

            {/* 2. 复习提醒 */}
            <article className="setting-card" role="listitem" aria-label="复习提醒设置">
              <div className="setting-header">
                <div className="setting-icon-wrapper orange">
                  <span className="material-icons" aria-hidden="true">replay</span>
                </div>
                <div className="setting-info">
                  <h3 className="setting-title">复习提醒</h3>
                  <p className="setting-desc">待复习单词达到一定数量时自动提醒</p>
                </div>
                <label className="toggle-switch" aria-label="复习提醒开关">
                  <input
                    type="checkbox"
                    checked={settings.reviewReminder}
                    onChange={(e) => toggleSetting('reviewReminder', e.target.checked)}
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>

              {settings.reviewReminder && (
                <div className="setting-detail">
                  <div className="threshold-setting">
                    <div className="threshold-header">
                      <span className="material-icons" aria-hidden="true">tune</span>
                      <span>提醒阈值设置</span>
                    </div>
                    <div className="threshold-content">
                      <p className="threshold-label">当待复习单词数达到以下数量时提醒：</p>
                      <div className="threshold-options">
                        {[5, 10, 20, 50].map(threshold => (
                          <label key={threshold} className="threshold-option">
                            <input
                              type="radio"
                              name="threshold"
                              value={threshold}
                              checked={settings.reviewThreshold === threshold}
                              onChange={() => setSettings(prev => ({ ...prev, reviewThreshold: threshold }))}
                            />
                            <span className="threshold-value">{threshold}</span>
                            <span className="threshold-unit">词</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 当前待复习状态 */}
                  <div className="review-status-bar">
                    <div className="review-status-info">
                      <span className="material-icons" aria-hidden="true">pending_actions</span>
                      <span>当前待复习：<strong>{pendingReviewCount}</strong> 词</span>
                    </div>
                    <div className="review-progress">
                      <div className="review-progress-bar">
                        <div
                          className="review-progress-fill"
                          style={{ width: `${reviewProgress}%` }}
                        ></div>
                      </div>
                      <span className="review-progress-text">
                        {reviewRemaining > 0 ? `距离提醒还差 ${reviewRemaining} 词` : '已达提醒条件！'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </article>

            {/* 3. 连续打卡提醒 */}
            <article className="setting-card" role="listitem" aria-label="连续打卡提醒设置">
              <div className="setting-header">
                <div className="setting-icon-wrapper red">
                  <span className="material-icons" aria-hidden="true">local_fire_department</span>
                </div>
                <div className="setting-info">
                  <h3 className="setting-title">连续打卡提醒</h3>
                  <p className="setting-desc">学习记录即将中断时提醒你继续学习</p>
                </div>
                <label className="toggle-switch" aria-label="连续打卡提醒开关">
                  <input
                    type="checkbox"
                    checked={settings.streakReminder}
                    onChange={(e) => toggleSetting('streakReminder', e.target.checked)}
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>

              {settings.streakReminder && (
                <div className="setting-detail">
                  <div className="streak-setting">
                    <div className="streak-header">
                      <span className="material-icons" aria-hidden="true">event_available</span>
                      <span>提醒规则</span>
                    </div>
                    <div className="streak-content">
                      <p className="streak-label">在每日学习截止前多长时间发送提醒：</p>
                      <div className="streak-options">
                        {[1, 2, 3, 4].map(hours => (
                          <label key={hours} className="streak-option">
                            <input
                              type="radio"
                              name="streakTime"
                              value={hours}
                              checked={settings.streakTime === hours}
                              onChange={() => setSettings(prev => ({ ...prev, streakTime: hours }))}
                            />
                            <span className="streak-time">{hours}</span>
                            <span className="streak-unit">小时前</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* 连续打卡状态 */}
                    <div className="streak-status">
                      <div className="streak-info">
                        <div className="streak-flame" aria-hidden="true">🔥</div>
                        <div className="streak-data">
                          <span className="streak-count">
                            已连续学习 <strong>{stats?.user?.streak_days || 0}</strong> 天
                          </span>
                          <span className="streak-tip">
                            保持学习，再坚持 {10 - (stats?.user?.streak_days || 0)} 天解锁新成就！
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </article>
          </div>

          {/* 提醒预览卡片 */}
          <section className="preview-card" aria-label="提醒预览">
            <div className="preview-header">
              <h3>
                <span className="material-icons" aria-hidden="true">preview</span>
                提醒预览效果
              </h3>
              <p className="preview-subtitle">开启后你将收到类似以下的通知</p>
            </div>
            <div className="notification-mockup">
              <div className="mockup-header">
                <span className="material-icons" aria-hidden="true">notifications</span>
                <span>英进阶 · 学习提醒</span>
                <span className="mockup-time">刚刚</span>
              </div>
              <div className="mockup-body">
                <p className="mockup-title">
                  {settings.dailyReminder && '📖 该学习了！'}
                  {settings.reviewReminder && !settings.dailyReminder && '🔄 复习时间到！'}
                  {settings.streakReminder && !settings.dailyReminder && !settings.reviewReminder && '🔥 别忘了学习！'}
                  {!settings.dailyReminder && !settings.reviewReminder && !settings.streakReminder && '💬 学习提醒已关闭'}
                </p>
                <p className="mockup-message">
                  {settings.dailyReminder && `今天还有新词等你学习，连续打卡第 ${stats?.user?.streak_days || 0} 天！加油💪`}
                  {settings.reviewReminder && !settings.dailyReminder && `你有 ${pendingReviewCount} 个单词需要复习，趁热打铁巩固记忆！📚`}
                  {settings.streakReminder && !settings.dailyReminder && !settings.reviewReminder && `你已经连续学习 ${stats?.user?.streak_days || 0} 天了，再坚持今天就能解锁新成就！🏆`}
                  {!settings.dailyReminder && !settings.reviewReminder && !settings.streakReminder && '开启提醒功能，让学习成为你的好习惯！'}
                </p>
              </div>
              <div className="mockup-actions">
                <button
                  className="mockup-btn primary"
                  onClick={() => showToastMessage('点击了"马上学习"')}
                >
                  马上学习
                </button>
                <button
                  className="mockup-btn secondary"
                  onClick={() => showToastMessage('点击了"稍后提醒"')}
                >
                  稍后提醒
                </button>
              </div>
            </div>
          </section>

          {/* 底部操作按钮 */}
          <div className="action-bar">
            <button className="btn-reset" onClick={resetSettings} aria-label="重置为默认设置">
              <span className="material-icons" aria-hidden="true">restart_alt</span>
              <span>恢复默认</span>
            </button>

          {/* 重置确认对话框 */}
          {showResetConfirm && (
            <div className="confirm-modal">
              <div className="confirm-backdrop" onClick={cancelReset} />
              <div className="confirm-dialog">
                <h3>确认重置</h3>
                <p>确定要恢复默认设置吗？此操作将清除所有自定义设置。</p>
                <div className="confirm-actions">
                  <button className="btn-cancel" onClick={cancelReset}>
                    取消
                  </button>
                  <button className="btn-danger" onClick={confirmReset}>
                    确定重置
                  </button>
                </div>
              </div>
            </div>
          )}
            <div className="action-right">
              <button className="btn-cancel" onClick={handleBack} aria-label="取消修改">
                <span>取消</span>
              </button>
              <button className="btn-save" onClick={saveSettings} aria-label="保存设置">
                <span className="material-icons" aria-hidden="true">check</span>
                <span>保存设置</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Toast 提示 */}
      {showToast && (
        <div className="toast show" role="alert" aria-live="assertive">
          <span className="material-icons" aria-hidden="true">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
