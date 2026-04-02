// 学习日历页面
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCalendarStore } from '../stores/calendarStore';
import './LearningCalendar.css';

export default function LearningCalendar() {
  const {
    currentMonth,
    currentView,
    selectedDate,
    showModal,
    getMonthlyStats,
    getMonthRecords,
    getStreakDays,
    setCurrentMonth,
    setCurrentView,
    setSelectedDate,
    setShowModal,
    goToToday,
    getRecord,
  } = useCalendarStore();

  const [toastMessage, setToastMessage] = useState('');
  const modalCloseButtonRef = useRef<HTMLButtonElement>(null);

  // 月度统计数据
  const monthlyStats = getMonthlyStats(currentMonth.year, currentMonth.month);
  // 连续打卡天数
  const streakDays = getStreakDays();
  // 月份记录
  const monthRecords = getMonthRecords(currentMonth.year, currentMonth.month);

  // 获取选中日期的详情
  const selectedRecord = selectedDate ? getRecord(selectedDate) : null;

  // 生成日历网格
  const generateCalendarGrid = () => {
    const year = currentMonth.year;
    const month = currentMonth.month;

    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);

    const startDayOfWeek = firstDay.getDay(); // 0-6 (周日=0)
    const daysInMonth = lastDay.getDate();

    const grid: Array<{
      day: number | null;
      date: string | null;
      isStudied: boolean;
      isToday: boolean;
      isFuture: boolean;
      wordCount?: number;
    }> = [];

    // 填充上个月的空白
    const adjustedStartDay = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1; // 周一=0
    for (let i = 0; i < adjustedStartDay; i++) {
      grid.push({ day: null, date: null, isStudied: false, isToday: false, isFuture: false });
    }

    // 填充本月日期
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const record = getRecord(dateStr);
      const isToday =
        day === today.getDate() &&
        month === today.getMonth() + 1 &&
        year === today.getFullYear();

      const currentDate = new Date(year, month - 1, day);
      const isFuture = currentDate > today;

      grid.push({
        day,
        date: dateStr,
        isStudied: !!record,
        isToday,
        isFuture,
        wordCount: record?.wordCount,
      });
    }

    return grid;
  };

  const calendarGrid = generateCalendarGrid();

  // Toast提示
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 2500);
  };

  // 月份切换
  const changeMonth = (delta: number) => {
    let newMonth = currentMonth.month + delta;
    let newYear = currentMonth.year;

    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }

    setCurrentMonth({ year: newYear, month: newMonth });
    showToast(`已切换到 ${newYear}年${newMonth}月`);
  };

  // 切换视图
  const toggleView = () => {
    const newView = currentView === 'month' ? 'week' : 'month';
    setCurrentView(newView);
    showToast(`已切换到${newView === 'month' ? '月' : '周'}视图`);
  };

  // 显示日期详情
  const showDayDetail = (date: string) => {
    setSelectedDate(date);
    setShowModal(true);
  };

  // 关闭弹窗
  const closeModal = () => {
    setShowModal(false);
    setTimeout(() => setSelectedDate(null), 300);
  };

  // 键盘事件处理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
      if (e.key === 'ArrowLeft') {
        changeMonth(-1);
      }
      if (e.key === 'ArrowRight') {
        changeMonth(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentMonth]);

  // 弹窗焦点管理
  useEffect(() => {
    if (showModal && modalCloseButtonRef.current) {
      setTimeout(() => {
        modalCloseButtonRef.current?.focus();
      }, 100);
    }
  }, [showModal]);

  return (
    <div className="learning-calendar-page">
      <a href="#main-content" className="skip-link">跳到主要内容</a>

      {/* 导航栏 */}
      <nav className="navbar" role="navigation" aria-label="主导航">
        <div className="nav-container">
          <div className="nav-left">
            <Link to="/dashboard" className="nav-back" aria-label="返回首页">
              <span className="material-icons">arrow_back</span>
            </Link>
            <div className="logo">
              <span className="logo-icon">📚</span>
              <span className="logo-text">英进阶</span>
            </div>
          </div>
          <div className="nav-right">
            <button className="nav-btn" onClick={goToToday} aria-label="回到今天">
              <span className="material-icons">today</span>
              <span className="btn-text">今天</span>
            </button>
            <button className="nav-btn" onClick={toggleView} aria-label="切换视图">
              <span className="material-icons">{currentView === 'month' ? 'view_agenda' : 'calendar_view_month'}</span>
              <span className="btn-text">{currentView === 'month' ? '月视图' : '周视图'}</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content" id="main-content">
        {/* 月度统计摘要 */}
        <section className="monthly-summary" aria-label="月度学习统计">
          <div className="summary-grid">
            <div className="summary-card highlight">
              <div className="summary-icon">
                <span className="material-icons">local_fire_department</span>
              </div>
              <div className="summary-value">{monthlyStats.studyDays}</div>
              <div className="summary-label">本月学习天数</div>
            </div>
            <div className="summary-card">
              <div className="summary-icon blue">
                <span className="material-icons">menu_book</span>
              </div>
              <div className="summary-value">{monthlyStats.wordCount}</div>
              <div className="summary-label">本月学习单词</div>
            </div>
            <div className="summary-card">
              <div className="summary-icon green">
                <span className="material-icons">timer</span>
              </div>
              <div className="summary-value">{(monthlyStats.duration / 60).toFixed(1)}h</div>
              <div className="summary-label">本月学习时长</div>
            </div>
            <div className="summary-card">
              <div className="summary-icon gold">
                <span className="material-icons">trending_up</span>
              </div>
              <div className="summary-value">{monthlyStats.correctRate}%</div>
              <div className="summary-label">本月平均正确率</div>
            </div>
          </div>
        </section>

        {/* 日历主体 */}
        <section className="calendar-section" aria-label="学习日历">
          {/* 月份导航 */}
          <div className="calendar-header">
            <button className="month-nav-btn" onClick={() => changeMonth(-1)} aria-label="上个月">
              <span className="material-icons">chevron_left</span>
            </button>
            <div className="month-display">
              <h2 className="month-title">{currentMonth.year}年{currentMonth.month}月</h2>
              <span className="month-streak">
                <span className="material-icons">local_fire_department</span>
                连续学习 {streakDays} 天
              </span>
            </div>
            <button className="month-nav-btn" onClick={() => changeMonth(1)} aria-label="下个月">
              <span className="material-icons">chevron_right</span>
            </button>
          </div>

          {/* 日历网格 */}
          <div className="calendar-wrapper" role="grid" aria-label={`${currentMonth.year}年${currentMonth.month}月日历`}>
            {/* 星期标题 */}
            <div className="weekday-row" role="row">
              <span className="weekday-cell" role="columnheader">一</span>
              <span className="weekday-cell" role="columnheader">二</span>
              <span className="weekday-cell" role="columnheader">三</span>
              <span className="weekday-cell" role="columnheader">四</span>
              <span className="weekday-cell" role="columnheader">五</span>
              <span className="weekday-cell weekend" role="columnheader">六</span>
              <span className="weekday-cell weekend" role="columnheader">日</span>
            </div>

            {/* 日期网格 */}
            <div className="days-grid" role="row">
              {calendarGrid.map((cell, index) => (
                <div
                  key={index}
                  className={`day-cell ${
                    cell.isStudied ? 'studied' : ''
                  } ${
                    cell.isToday ? 'today' : ''
                  } ${
                    cell.isFuture ? 'future' : ''
                  } ${!cell.day ? 'empty' : ''}`}
                  role="gridcell"
                  tabIndex={!cell.day || cell.isFuture ? -1 : 0}
                  aria-label={
                    cell.day
                      ? `${currentMonth.month}月${cell.day}日，${cell.isToday ? '今天，' : ''}${cell.isStudied ? `已学习，${cell.wordCount}个单词` : '未学习'}`
                      : undefined
                  }
                  onClick={() => cell.date && showDayDetail(cell.date)}
                >
                  {cell.day && (
                    <>
                      <span className="day-number">{cell.day}</span>
                      {cell.isStudied && (
                        <div className="day-indicator">
                          <span className={`dot ${cell.isToday ? 'today-dot' : 'studied-dot'}`}></span>
                        </div>
                      )}
                      {cell.isStudied && (
                        <span className="day-count">{cell.wordCount}词</span>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 图例 */}
          <div className="calendar-legend">
            <div className="legend-item">
              <span className="legend-dot studied"></span>
              <span className="legend-text">已完成学习</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot today"></span>
              <span className="legend-text">今天（学习中）</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot miss"></span>
              <span className="legend-text">未学习</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot future"></span>
              <span className="legend-text">未来</span>
            </div>
          </div>
        </section>

        {/* 连续打卡进度 */}
        <section className="streak-section" aria-label="学习连续打卡">
          <div className="streak-card">
            <div className="streak-header">
              <div className="streak-title-area">
                <span className="streak-fire">🔥</span>
                <div>
                  <h2>连续学习 {streakDays} 天</h2>
                  <p>再坚持 {10 - (streakDays % 10)} 天即可获得徽章！</p>
                </div>
              </div>
              <div className="streak-progress-text">{streakDays}/10 天</div>
            </div>
            <div className="streak-progress-track">
              <div className="streak-progress-fill" style={{ width: `${Math.min((streakDays % 10) * 10, 100)}%` }}></div>
              <div className="streak-milestone" style={{ left: '100%' }}>
                <span className="material-icons">emoji_events</span>
                <span className="milestone-label">🏆 徽章</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 日期详情弹窗 */}
      {showModal && selectedRecord && (
        <div
          className="modal"
          id="dayDetailModal"
          role="dialog"
          aria-modal="true"
          aria-label="日期学习详情"
        >
          <div className="modal-backdrop" onClick={closeModal}></div>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h2 id="modalDateTitle">{selectedDate} 学习详情</h2>
                <button
                  ref={modalCloseButtonRef}
                  className="close-btn"
                  onClick={closeModal}
                  aria-label="关闭"
                >
                  <span className="material-icons">close</span>
                </button>
              </div>
              <div className="modal-body">
                <div className="detail-stats">
                  <div className="detail-stat-item">
                    <span className="material-icons">menu_book</span>
                    <div>
                      <div className="detail-stat-value">{selectedRecord.wordCount}</div>
                      <div className="detail-stat-label">学习单词</div>
                    </div>
                  </div>
                  <div className="detail-stat-item">
                    <span className="material-icons">timer</span>
                    <div>
                      <div className="detail-stat-value">{selectedRecord.duration}分钟</div>
                      <div className="detail-stat-label">学习时长</div>
                    </div>
                  </div>
                  <div className="detail-stat-item">
                    <span className="material-icons">check_circle</span>
                    <div>
                      <div className="detail-stat-value">{selectedRecord.correctRate}%</div>
                      <div className="detail-stat-label">正确率</div>
                    </div>
                  </div>
                </div>

                <div className="detail-activities">
                  <h3>学习活动</h3>
                  <div className="activity-list">
                    {selectedRecord.activities.map((activity, index) => (
                      <div key={index} className="activity-item">
                        <div
                          className="activity-icon"
                          style={{
                            background:
                              activity.type === 'flashcard'
                                ? 'var(--primary-light)'
                                : activity.type === 'quiz'
                                ? 'rgba(82, 196, 26, 0.1)'
                                : activity.type === 'review'
                                ? 'var(--gold-light)'
                                : 'var(--secondary-color)',
                          }}
                        >
                          <span
                            className="material-icons"
                            style={{
                              color:
                                activity.type === 'flashcard'
                                  ? 'var(--primary-color)'
                                  : activity.type === 'quiz'
                                  ? 'var(--success-color)'
                                  : activity.type === 'review'
                                  ? 'var(--gold)'
                                  : 'var(--text-secondary)',
                            }}
                          >
                            {activity.type === 'flashcard'
                              ? 'style'
                              : activity.type === 'quiz'
                              ? 'quiz'
                              : activity.type === 'review'
                              ? 'autorenew'
                              : 'hearing'}
                          </span>
                        </div>
                        <div className="activity-info">
                          <span className="activity-name">{activity.name}</span>
                          <span className="activity-detail">{activity.detail}</span>
                        </div>
                        <span className="activity-time">{activity.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="detail-words">
                  <h3>重点单词</h3>
                  <div className="word-chips">
                    {selectedRecord.words.slice(0, 5).map((word, index) => (
                      <span key={index} className="word-chip">
                        {word}
                      </span>
                    ))}
                    {selectedRecord.words.length > 5 && (
                      <span className="word-chip">+{selectedRecord.words.length - 5}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="modal-btn secondary" onClick={closeModal}>
                  关闭
                </button>
                <button className="modal-btn primary" onClick={() => { closeModal(); showToast('已加入复习队列'); }}>
                  <span className="material-icons" style={{ fontSize: '18px', marginRight: '4px' }}>replay</span>
                  复习当日单词
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast 提示 */}
      {toastMessage && (
        <div className="toast show" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
