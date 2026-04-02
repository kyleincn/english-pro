import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLeaderboardStore } from '../stores/leaderboardStore';
import { useAuthStore } from '../stores/authStore';
import './Leaderboard.css';

export default function Leaderboard() {
  const { user } = useAuthStore();
  const {
    entries,
    myRank,
    currentType,
    page,
    totalPages,
    isLoading,
    error,
    setType,
    fetchLeaderboard,
    fetchMyRank,
    setPage,
  } = useLeaderboardStore();

  const rankBarRefs = useRef<(HTMLDivElement | null)[]>([]);

  // 加载数据
  useEffect(() => {
    fetchLeaderboard();
    fetchMyRank();
  }, [fetchLeaderboard, fetchMyRank]);

  // 动画效果 - 使用 requestAnimationFrame 优化性能
  useEffect(() => {
    if (entries.length === 0) return;

    const maxValue = entries[0]?.[currentType === 'xp' ? 'total_xp' : currentType === 'words' ? 'total_words' : 'streak_days'] || 1;

    const animate = () => {
      rankBarRefs.current.forEach((bar, index) => {
        if (bar) {
          const value = entries[index]?.[currentType === 'xp' ? 'total_xp' : currentType === 'words' ? 'total_words' : 'streak_days'] || 0;
          const width = Math.min(100, (value / maxValue) * 100);
          bar.style.width = `${width}%`;
        }
      });
    };

    requestAnimationFrame(animate);
  }, [entries, currentType]);

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'words': return '单词数';
      case 'streak': return '连续天数';
      case 'xp': return '总XP';
      default: return type;
    }
  };

  const getTypeValue = (entry: typeof entries[0]) => {
    switch (currentType) {
      case 'words': return entry.total_words;
      case 'streak': return entry.streak_days;
      case 'xp': return entry.total_xp;
      default: return entry.total_xp;
    }
  };

  const typeOptions = [
    { key: 'xp', label: '🏆 总XP' },
    { key: 'words', label: '📚 单词数' },
    { key: 'streak', label: '🔥 连续天数' },
  ];

  return (
    <div className="leaderboard-page">
      {/* 导航栏 */}
      <nav className="navbar" role="navigation" aria-label="主导航栏">
        <div className="nav-container">
          <div className="nav-left">
            <Link to="/profile" className="nav-back" aria-label="返回个人中心">
              <span className="material-icons">arrow_back</span>
            </Link>
            <div className="logo">
              <span className="logo-icon">🏅</span>
              <span className="logo-text">排行榜</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {/* 我的排名卡片 */}
        {myRank && (
          <section className="my-rank-card" aria-label="我的排名">
            <div className="my-rank-header">
              <div className="my-rank-avatar">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.username} />
                ) : (
                  <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
                )}
              </div>
              <div className="my-rank-info">
                <h2 className="my-rank-username">{user?.username || '我'}</h2>
                <p className="my-rank-position">
                  第 <span className="rank-number">{myRank.rank}</span> 名
                </p>
              </div>
              <div className="my-rank-value">
                <span className="value-number">{getTypeValue({
                  rank: 0,
                  user_id: 0,
                  username: '',
                  total_words: myRank.stats.total_words,
                  streak_days: myRank.stats.streak_days,
                  total_xp: myRank.stats.total_xp,
                })}</span>
                <span className="value-label">{getTypeLabel(currentType)}</span>
              </div>
            </div>
          </section>
        )}

        {/* 筛选标签 */}
        <section className="filter-section" aria-label="排行榜类型筛选">
          <div className="filter-tabs" role="tablist">
            {typeOptions.map(opt => (
              <button
                key={opt.key}
                className={`filter-tab ${currentType === opt.key ? 'active' : ''}`}
                onClick={() => setType(opt.key as 'xp' | 'words' | 'streak')}
                role="tab"
                aria-selected={currentType === opt.key}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* 错误提示 */}
        {error && (
          <div className="error-message" role="alert">
            <span className="material-icons">error_outline</span>
            <span>{error}</span>
          </div>
        )}

        {/* 排行榜列表 */}
        <section className="leaderboard-section" aria-label="排行榜列表">
          {isLoading && entries.length === 0 ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>加载中...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📊</span>
              <p>暂无排行榜数据</p>
              <p className="empty-hint">开始学习来上榜吧！</p>
            </div>
          ) : (
            <>
              {/* Top 10 列表 */}
              <div className="leaderboard-list" role="list">
                {/* 前三名特殊展示 */}
                {entries.slice(0, 3).length > 0 && (
                  <div className="top-three" role="list">
                    {entries.slice(0, 3).map((entry, index) => {
                      const medals = ['🥇', '🥈', '🥉'];
                      const isMe = entry.user_id === user?.id;
                      return (
                        <div
                          key={entry.user_id}
                          className={`top-item ${isMe ? 'me' : ''}`}
                          role="listitem"
                        >
                          <div className="top-medal" aria-label={`第${index + 1}名`}>
                            {medals[index]}
                          </div>
                          <div className="top-avatar">
                            {entry.avatar_url ? (
                              <img src={entry.avatar_url} alt={entry.username} />
                            ) : (
                              <span>{entry.username?.[0]?.toUpperCase()}</span>
                            )}
                          </div>
                          <div className="top-name">{entry.username}</div>
                          <div className="top-value">
                            {getTypeValue(entry).toLocaleString()} {getTypeLabel(currentType)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 完整列表 */}
                <div className="rank-list">
                  {entries.map((entry, index) => {
                    const isMe = entry.user_id === user?.id;
                    const rankInList = page === 1 ? index + 1 : (page - 1) * 10 + index + 1;
                    const maxValue = entries[0]?.[currentType === 'xp' ? 'total_xp' : currentType === 'words' ? 'total_words' : 'streak_days'] || 1;
                    const percentage = (getTypeValue(entry) / maxValue) * 100;

                    return (
                      <div
                        key={entry.user_id}
                        className={`rank-item ${isMe ? 'me' : ''}`}
                        role="listitem"
                      >
                        <div className="rank-position">
                          {rankInList <= 3 ? (
                            <span className="medal-small">{['🥇', '🥈', '🥉'][rankInList - 1]}</span>
                          ) : (
                            <span className="rank-num">#{rankInList}</span>
                          )}
                        </div>
                        <div className="rank-user">
                          <div className="rank-avatar">
                            {entry.avatar_url ? (
                              <img src={entry.avatar_url} alt={entry.username} />
                            ) : (
                              <span>{entry.username?.[0]?.toUpperCase()}</span>
                            )}
                          </div>
                          <div className="rank-name">
                            {entry.username}
                            {isMe && <span className="me-tag">我</span>}
                          </div>
                        </div>
                        <div className="rank-stats">
                          <div className="rank-bar-container">
                            <div
                              ref={el => rankBarRefs.current[index] = el}
                              className="rank-bar"
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <div className="rank-value">
                            {getTypeValue(entry).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 分页 */}
              {totalPages > 1 && (
                <nav className="pagination" aria-label="排行榜分页">
                  <button
                    className="page-btn"
                    onClick={() => setPage(page - 1)}
                    disabled={page <= 1}
                    aria-label="上一页"
                  >
                    <span className="material-icons">chevron_left</span>
                  </button>
                  <span className="page-info">
                    {page} / {totalPages}
                  </span>
                  <button
                    className="page-btn"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                    aria-label="下一页"
                  >
                    <span className="material-icons">chevron_right</span>
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
