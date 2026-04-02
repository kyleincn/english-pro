import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useReviewStore } from '../stores/reviewStore';
import { useAuthStore } from '../stores/authStore';
import './Review.css';

export default function Review() {
  const { user } = useAuthStore();
  const {
    overview,
    dueWords,
    currentWord,
    reviewedCount,
    correctCount,
    wrongCount,
    isLoading,
    error,
    fetchOverview,
    fetchDueWords,
    submitReview
  } = useReviewStore();

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleStartReview = () => {
    fetchDueWords(50);
  };

  const handleAnswer = async (isCorrect: boolean) => {
    await submitReview(isCorrect);
  };

  const accuracy = reviewedCount > 0 
    ? Math.round((correctCount / reviewedCount) * 100) 
    : 0;

  // 复习完成
  if (dueWords.length > 0 && !currentWord) {
    return (
      <div className="review-page">
        <nav className="top-nav">
          <div className="nav-brand">
            <span className="logo">📚</span>
            <span className="brand-name">英进阶</span>
          </div>
          <div className="nav-links">
            <Link to="/dashboard" className="nav-link">首页</Link>
            <Link to="/learning" className="nav-link">学习</Link>
            <Link to="/review" className="nav-link active">复习</Link>
            <Link to="/profile" className="nav-link">我的</Link>
          </div>
          <div className="nav-user">
            <span className="username">{user?.username}</span>
            <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
          </div>
        </nav>

        <div className="review-content">
          <div className="review-completion">
            <div className="completion-icon">🎉</div>
            <h2>复习完成！</h2>
            <div className="review-summary">
              <div className="summary-item">
                <span className="summary-value">{reviewedCount}</span>
                <span className="summary-label">复习单词</span>
              </div>
              <div className="summary-item">
                <span className="summary-value correct">{correctCount}</span>
                <span className="summary-label">正确</span>
              </div>
              <div className="summary-item">
                <span className="summary-value wrong">{wrongCount}</span>
                <span className="summary-label">错误</span>
              </div>
              <div className="summary-item">
                <span className="summary-value">{accuracy}%</span>
                <span className="summary-label">正确率</span>
              </div>
            </div>
            <div className="completion-actions">
              <Link to="/dashboard" className="btn-primary">
                返回首页
              </Link>
              <button onClick={handleStartReview} className="btn-secondary">
                继续复习
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="review-page">
      {/* 顶部导航 */}
      <nav className="top-nav">
        <div className="nav-brand">
          <span className="logo">📚</span>
          <span className="brand-name">英进阶</span>
        </div>
        <div className="nav-links">
          <Link to="/dashboard" className="nav-link">首页</Link>
          <Link to="/learning" className="nav-link">学习</Link>
          <Link to="/review" className="nav-link active">复习</Link>
          <Link to="/profile" className="nav-link">我的</Link>
        </div>
        <div className="nav-user">
          <span className="username">{user?.username}</span>
          <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
        </div>
      </nav>

      <div className="review-content">
        {!currentWord ? (
          // 复习概览界面
          <div className="review-overview">
            <h1>🔄 复习中心</h1>

            {isLoading ? (
              <div className="loading">加载中...</div>
            ) : error ? (
              <div className="error">{error}</div>
            ) : (
              <>
                {/* 统计卡片 */}
                <div className="stats-cards">
                  <div className="stat-card due">
                    <div className="stat-icon">📋</div>
                    <div className="stat-info">
                      <span className="stat-value">{overview?.dueCount || 0}</span>
                      <span className="stat-label">待复习</span>
                    </div>
                  </div>
                  <div className="stat-card reviewed">
                    <div className="stat-icon">✅</div>
                    <div className="stat-info">
                      <span className="stat-value">{overview?.todayStats?.reviewed || 0}</span>
                      <span className="stat-label">今日已复习</span>
                    </div>
                  </div>
                  <div className="stat-card accuracy">
                    <div className="stat-icon">🎯</div>
                    <div className="stat-info">
                      <span className="stat-value">{overview?.todayStats?.accuracy || 0}%</span>
                      <span className="stat-label">正确率</span>
                    </div>
                  </div>
                </div>

                {/* 复习计划 */}
                <div className="review-plan">
                  <h2>复习计划</h2>
                  <div className="plan-list">
                    <div className={`plan-item ${overview?.plan?.immediate ? 'active' : ''}`}>
                      <span className="plan-dot immediate" />
                      <span className="plan-label">立即复习</span>
                      <span className="plan-count">{overview?.plan?.immediate || 0} 词</span>
                    </div>
                    <div className="plan-item">
                      <span className="plan-dot today" />
                      <span className="plan-label">今天</span>
                      <span className="plan-count">{overview?.plan?.today || 0} 词</span>
                    </div>
                    <div className="plan-item">
                      <span className="plan-dot tomorrow" />
                      <span className="plan-label">明天</span>
                      <span className="plan-count">{overview?.plan?.tomorrow || 0} 词</span>
                    </div>
                    <div className="plan-item">
                      <span className="plan-dot week" />
                      <span className="plan-label">本周</span>
                      <span className="plan-count">{overview?.plan?.thisWeek || 0} 词</span>
                    </div>
                  </div>
                </div>

                {/* 开始复习按钮 */}
                <button 
                  className="start-review-btn"
                  onClick={handleStartReview}
                  disabled={!overview?.dueCount}
                >
                  {overview?.dueCount ? '开始复习' : '暂无待复习单词'}
                </button>

                {overview?.dueCount === 0 && (
                  <p className="no-review-hint">
                    太棒了！你已经完成了所有复习任务，去学习新单词吧～
                  </p>
                )}
              </>
            )}
          </div>
        ) : (
          // 复习界面
          <div className="review-session">
            {/* 进度 */}
            <div className="review-progress">
              <div className="progress-stats">
                <span>已复习: {reviewedCount}</span>
                <span>剩余: {dueWords.length - reviewedCount}</span>
                <span className="accuracy">正确率: {accuracy}%</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ width: `${(reviewedCount / dueWords.length) * 100}%` }}
                />
              </div>
            </div>

            {/* 复习卡片 */}
            <div className="review-card">
              <div className="word-section">
                <h2 className="word">{currentWord.word}</h2>
                {currentWord.phonetic && (
                  <p className="phonetic">{currentWord.phonetic}</p>
                )}
              </div>

              <div className="divider" />

              <div className="definition-section">
                <span className="part-of-speech">{currentWord.partOfSpeech}</span>
                <p className="definition">{currentWord.definition}</p>
              </div>

              {/* 词根词缀 */}
              {(currentWord.root || currentWord.prefix || currentWord.suffix) && (
                <div className="morphology-section">
                  <h4>📖 词根词缀</h4>
                  <div className="morphology-items">
                    {currentWord.prefix && (
                      <span className="morph prefix">{currentWord.prefix}</span>
                    )}
                    {currentWord.root && (
                      <span className="morph root">{currentWord.root}</span>
                    )}
                    {currentWord.suffix && (
                      <span className="morph suffix">{currentWord.suffix}</span>
                    )}
                  </div>
                </div>
              )}

              {/* 例句 */}
              {currentWord.example && (
                <div className="example-section">
                  <h4>💬 例句</h4>
                  <p className="example-text">{currentWord.example}</p>
                  {currentWord.exampleTranslation && (
                    <p className="example-translation">{currentWord.exampleTranslation}</p>
                  )}
                </div>
              )}

              {/* 复习状态 */}
              <div className="review-status">
                <span className={`status-badge ${currentWord.status}`}>
                  {currentWord.status === 'new' ? '新词' : 
                   currentWord.status === 'learning' ? '学习中' : '已掌握'}
                </span>
                <span className="review-count">
                  已复习 {currentWord.reviewCount} 次
                </span>
              </div>
            </div>

            {/* 操作按钮 - 三档艾宾浩斯反馈 */}
            <div className="review-actions three-level">
              <button
                className="btn-wrong"
                onClick={() => handleAnswer(1)}
                title="完全没记住，需要立即复习"
              >
                <span className="btn-icon">😵</span>
                <span>没记住</span>
                <small>立即复习</small>
              </button>
              <button
                className="btn-partial"
                onClick={() => handleAnswer(2)}
                title="有点印象，需要短期复习"
              >
                <span className="btn-icon">🤔</span>
                <span>有点印象</span>
                <small>1天后复习</small>
              </button>
              <button
                className="btn-correct"
                onClick={() => handleAnswer(3)}
                title="完全记住，按正常周期复习"
              >
                <span className="btn-icon">😊</span>
                <span>记住了</span>
                <small>3天后复习</small>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
