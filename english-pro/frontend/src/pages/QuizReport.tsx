import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useVocabularyBookStore } from '../stores/vocabularyBookStore';
import type { QuizResult } from '../types';
import './QuizReport.css';

export default function QuizReport() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const { addToVocabularyBook } = useVocabularyBookStore();
  
  const [addedWords, setAddedWords] = useState<Set<number>>(new Set());
  
  // 从导航状态获取结果
  const result = location.state?.result as QuizResult | undefined;
  
  // 如果没有结果，重定向到测验页
  if (!result) {
    navigate('/quiz');
    return null;
  }

  const { summary, wrong_words } = result;
  const accuracy = Math.round((summary.correct / summary.total) * 100);

  // 处理加入生词本
  const handleAddToVocab = async (wordId: number) => {
    const success = await addToVocabularyBook(wordId);
    if (success) {
      setAddedWords(prev => new Set(prev).add(wordId));
    }
  };

  // 计算艾宾浩斯复习时间建议
  const getReviewSchedule = (wrongCount: number) => {
    const now = new Date();
    const schedules = [];
    
    if (wrongCount === 0) {
      // 全对，按标准艾宾浩斯周期
      schedules.push(
        { label: '20分钟后', time: new Date(now.getTime() + 20 * 60 * 1000) },
        { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000) },
        { label: '9小时后', time: new Date(now.getTime() + 9 * 60 * 60 * 1000) }
      );
    } else if (wrongCount <= 2) {
      // 错1-2题，加强复习
      schedules.push(
        { label: '10分钟后', time: new Date(now.getTime() + 10 * 60 * 1000) },
        { label: '30分钟后', time: new Date(now.getTime() + 30 * 60 * 1000) },
        { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000) }
      );
    } else {
      // 错3题以上，立即重点复习
      schedules.push(
        { label: '立即', time: now },
        { label: '15分钟后', time: new Date(now.getTime() + 15 * 60 * 1000) },
        { label: '1小时后', time: new Date(now.getTime() + 60 * 60 * 1000) }
      );
    }
    
    return schedules;
  };

  const reviewSchedule = getReviewSchedule(wrong_words.length);

  // 根据得分给出评价
  const getEvaluation = (score: number) => {
    if (score >= 90) return { text: '太棒了！🎉', color: '#52c41a' };
    if (score >= 70) return { text: '做得不错！👍', color: '#4a90e2' };
    if (score >= 50) return { text: '继续加油！💪', color: '#faad14' };
    return { text: '再试一次吧！📚', color: '#ff4d4f' };
  };

  const evaluation = getEvaluation(summary.score);

  return (
    <div className="quiz-report-page">
      {/* 顶部导航 */}
      <nav className="top-nav">
        <div className="nav-brand">
          <span className="logo">📚</span>
          <span className="brand-name">英进阶</span>
        </div>
        <div className="nav-links">
          <Link to="/dashboard" className="nav-link">首页</Link>
          <Link to="/learning" className="nav-link">学习</Link>
          <Link to="/review" className="nav-link">复习</Link>
          <Link to="/quiz" className="nav-link active">测验</Link>
          <Link to="/profile" className="nav-link">我的</Link>
        </div>
        <div className="nav-user">
          <span className="username">{user?.username}</span>
          <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
        </div>
      </nav>

      <div className="report-content">
        {/* 成绩卡片 */}
        <div className="score-card">
          <div className="score-circle" style={{ '--score-color': evaluation.color } as React.CSSProperties}>
            <div className="score-inner">
              <span className="score-value">{summary.score}</span>
              <span className="score-label">分</span>
            </div>
          </div>
          <h2 className="evaluation-text" style={{ color: evaluation.color }}>
            {evaluation.text}
          </h2>
        </div>

        {/* 统计详情 */}
        <div className="stats-detail">
          <div className="stat-item">
            <span className="stat-label">总题数</span>
            <span className="stat-value">{summary.total}</span>
          </div>
          <div className="stat-item correct">
            <span className="stat-label">正确</span>
            <span className="stat-value">{summary.correct}</span>
          </div>
          <div className="stat-item wrong">
            <span className="stat-label">错误</span>
            <span className="stat-value">{summary.wrong}</span>
          </div>
          <div className="stat-item accuracy">
            <span className="stat-label">正确率</span>
            <span className="stat-value">{accuracy}%</span>
          </div>
          {summary.duration_seconds && (
            <div className="stat-item time">
              <span className="stat-label">用时</span>
              <span className="stat-value">
                {Math.floor(summary.duration_seconds / 60)}分{summary.duration_seconds % 60}秒
              </span>
            </div>
          )}
        </div>

        {/* 错误单词列表 */}
        {wrong_words.length > 0 && (
          <div className="wrong-words-section">
            <h3>📖 错题回顾</h3>
            <p className="section-hint">以下单词需要加强记忆</p>
            <div className="wrong-words-list">
              {wrong_words.map((word, index) => (
                <div key={word.word_id} className="wrong-word-card">
                  <div className="word-number">{index + 1}</div>
                  <div className="word-info">
                    <div className="word-header">
                      <span className="word-text">{word.word}</span>
                      <span className="word-definition">{word.definition}</span>
                    </div>
                    <div className="answer-comparison">
                      <span className="your-answer">
                        你的答案：{word.your_answer || '(未作答)'}
                      </span>
                      <span className="correct-answer">
                        正确答案：{word.correct_answer}
                      </span>
                    </div>
                  </div>
                  <button
                    className={`btn-add-review ${addedWords.has(word.word_id) ? 'added' : ''}`}
                    onClick={() => handleAddToVocab(word.word_id)}
                    disabled={addedWords.has(word.word_id)}
                  >
                    {addedWords.has(word.word_id) ? '✓ 已加入' : '+ 加入生词本'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 艾宾浩斯复习建议 */}
        <div className="review-schedule-section">
          <h3>⏰ 复习时间建议</h3>
          <p className="schedule-hint">
            根据艾宾浩斯遗忘曲线，建议按以下时间复习：
          </p>
          <div className="schedule-list">
            {reviewSchedule.map((item, index) => (
              <div key={index} className="schedule-item">
                <span className="schedule-label">{item.label}</span>
                <span className="schedule-time">
                  {item.time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
          <div className="schedule-tip">
            💡 提示：错题会自动加入复习队列，可在"复习"页面查看
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="report-actions">
          <Link to="/quiz" className="btn btn-primary">
            🔄 再测一次
          </Link>
          <Link to="/review" className="btn btn-secondary">
            📚 去复习
          </Link>
          <Link to="/dashboard" className="btn btn-secondary">
            🏠 返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
