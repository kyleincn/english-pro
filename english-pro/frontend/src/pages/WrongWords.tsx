// 易错词库页面
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWrongWordsStore } from '../stores/wrongWordsStore';
import './WrongWords.css';

export default function WrongWords() {
  const {
    filter,
    sortField,
    sortOrder,
    selectedWords,
    getFilteredWords,
    getStats,
    setFilter,
    setSort,
    toggleWordSelection,
    clearSelection,
    selectAll,
    addSelectedToReview,
    addAllToReview,
    markAsMastered,
    deleteSelectedWords,
  } = useWrongWordsStore();

  const [toastMessage, setToastMessage] = useState('');

  // 过滤后的单词列表
  const filteredWords = getFilteredWords();
  // 统计数据
  const stats = getStats();
  // 是否全选
  const isAllSelected = filteredWords.length > 0 && selectedWords.size === filteredWords.length;

  // Toast提示
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 2500);
  };

  // 搜索过滤
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter({ search: e.target.value });
  };

  // 错误次数筛选
  const handleFrequencyFilter = (frequency: 'all' | '3+' | '2' | '1') => {
    setFilter({ frequency });
  };

  // 一键复习全部
  const handleAddAllToReview = () => {
    if (filteredWords.length === 0) {
      showToast('没有易错词可复习');
      return;
    }
    addAllToReview();
    showToast(`已将${filteredWords.length}个易错词加入复习队列`);
  };

  // 批量复习选中
  const handleAddSelectedToReview = () => {
    if (selectedWords.size === 0) {
      showToast('请先选择要复习的单词');
      return;
    }
    addSelectedToReview();
    showToast(`已将${selectedWords.size}个易错词加入复习队列`);
  };

  // 批量删除选中
  const handleDeleteSelected = () => {
    if (selectedWords.size === 0) {
      showToast('请先选择要删除的单词');
      return;
    }
    if (!window.confirm(`确定要删除选中的${selectedWords.size}个易错词吗？`)) {
      return;
    }
    deleteSelectedWords();
    showToast(`已删除${selectedWords.size}个易错词`);
  };

  return (
    <div className="wrong-words-page">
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
            <button
              className="nav-btn primary"
              onClick={handleAddAllToReview}
              aria-label="一键复习全部易错词"
            >
              <span className="material-icons">playlist_add</span>
              <span className="btn-text">一键复习</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content" id="main-content">
        {/* 易错词统计 */}
        <section className="wrong-stats" aria-label="易错词统计">
          <div className="stats-grid">
            <div className="stat-card total">
              <div className="stat-icon">
                <span className="material-icons">error_outline</span>
              </div>
              <div className="stat-info">
                <span className="stat-value">{stats.total}</span>
                <span className="stat-label">易错词总数</span>
              </div>
            </div>
            <div className="stat-card frequent">
              <div className="stat-icon">
                <span className="material-icons">priority_high</span>
              </div>
              <div className="stat-info">
                <span className="stat-value">{stats.frequent}</span>
                <span className="stat-label">高频错误（≥3次）</span>
              </div>
            </div>
            <div className="stat-card today">
              <div className="stat-icon">
                <span className="material-icons">today</span>
              </div>
              <div className="stat-info">
                <span className="stat-value">{stats.todayNew}</span>
                <span className="stat-label">今日新增</span>
              </div>
            </div>
            <div className="stat-card mastered">
              <div className="stat-icon">
                <span className="material-icons">check_circle</span>
              </div>
              <div className="stat-info">
                <span className="stat-value">{stats.mastered}</span>
                <span className="stat-label">已掌握（纠错成功）</span>
              </div>
            </div>
          </div>
        </section>

        {/* 筛选和排序 */}
        <section className="filter-section" aria-label="筛选条件">
          <div className="filter-bar">
            <div className="search-box">
              <span className="material-icons">search</span>
              <input
                type="text"
                placeholder="搜索单词或释义..."
                value={filter.search}
                onChange={handleSearch}
                aria-label="搜索单词"
              />
            </div>
            <div className="filter-controls">
              <div className="filter-group">
                <span className="filter-label">错误次数：</span>
                <div className="filter-tabs" role="tablist" aria-label="按错误次数筛选">
                  <button
                    className={`filter-tab ${filter.frequency === 'all' ? 'active' : ''}`}
                    role="tab"
                    aria-selected={filter.frequency === 'all'}
                    onClick={() => handleFrequencyFilter('all')}
                  >
                    全部
                  </button>
                  <button
                    className={`filter-tab ${filter.frequency === '3+' ? 'active' : ''}`}
                    role="tab"
                    aria-selected={filter.frequency === '3+'}
                    onClick={() => handleFrequencyFilter('3+')}
                  >
                    ≥3次
                  </button>
                  <button
                    className={`filter-tab ${filter.frequency === '2' ? 'active' : ''}`}
                    role="tab"
                    aria-selected={filter.frequency === '2'}
                    onClick={() => handleFrequencyFilter('2')}
                  >
                    2次
                  </button>
                  <button
                    className={`filter-tab ${filter.frequency === '1' ? 'active' : ''}`}
                    role="tab"
                    aria-selected={filter.frequency === '1'}
                    onClick={() => handleFrequencyFilter('1')}
                  >
                    1次
                  </button>
                </div>
              </div>
              <div className="sort-control">
                <button className="sort-btn" onClick={() => setSort('errorCount')} aria-label="按错误次数排序">
                  <span className="material-icons">sort</span>
                  <span>错误次数 {sortField === 'errorCount' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 批量操作栏 */}
        {selectedWords.size > 0 && (
          <section className="batch-actions" aria-label="批量操作">
            <div className="batch-bar">
              <span className="batch-info">已选择 {selectedWords.size} 个单词</span>
              <div className="batch-buttons">
                <button className="batch-btn" onClick={() => clearSelection()}>
                  取消选择
                </button>
                <button
                  className="batch-btn primary"
                  onClick={handleAddSelectedToReview}
                >
                  加入复习
                </button>
                <button
                  className="batch-btn danger"
                  onClick={handleDeleteSelected}
                >
                  删除
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 易错词列表 */}
        <section className="words-list" aria-label="易错词列表">
          {filteredWords.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🎉</span>
              <h3>暂无易错词</h3>
              <p>你做得很好，继续保持！</p>
            </div>
          ) : (
            <>
              <div className="list-header">
                <label className="select-all">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={(e) => (e.target.checked ? selectAll() : clearSelection())}
                  />
                  <span>全选</span>
                </label>
              </div>
              <div className="words-grid">
                {filteredWords.map((word) => (
                  <div
                    key={word.wordId}
                    className={`word-card ${selectedWords.has(word.wordId) ? 'selected' : ''}`}
                  >
                    <div className="word-card-header">
                      <div className="word-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedWords.has(word.wordId)}
                          onChange={() => toggleWordSelection(word.wordId)}
                          aria-label={`选择${word.word}`}
                        />
                      </div>
                      <div className="word-error-badge">
                        <span className="material-icons">error</span>
                        <span className="error-count">{word.errorCount}次</span>
                      </div>
                    </div>
                    <div className="word-card-body">
                      <h3 className="word-title">{word.word}</h3>
                      <p className="word-phonetic">{word.phonetic}</p>
                      <p className="word-meaning">{word.meaning}</p>
                      <div className="word-details">
                        <span className="detail-item">
                          <span className="material-icons">history</span>
                          最后错误：{new Date(word.lastErrorTime).toLocaleDateString()}
                        </span>
                      </div>
                      {word.userWrongAnswer && (
                        <div className="wrong-answer-box">
                          <span className="wrong-label">你的错误答案：</span>
                          <span className="wrong-answer">{word.userWrongAnswer}</span>
                        </div>
                      )}
                    </div>
                    <div className="word-card-footer">
                      {!word.mastered ? (
                        <button
                          className="master-btn"
                          onClick={() => {
                            markAsMastered(word.wordId);
                            showToast('已标记为掌握');
                          }}
                        >
                          <span className="material-icons">check_circle</span>
                          标记为掌握
                        </button>
                      ) : (
                        <div className="mastered-badge">
                          <span className="material-icons">verified</span>
                          已掌握
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Toast 提示 */}
      {toastMessage && (
        <div className="toast show" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
