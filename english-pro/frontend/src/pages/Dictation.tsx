import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useDictationStore } from '../stores/dictationStore';
import './Dictation.css';

export default function Dictation() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    questions,
    currentQuestionIndex,
    currentQuestion,
    userAnswer,
    hasAnswered,
    isCorrect,
    isLoading,
    error,
    isComplete,
    result,
    hintLevel,
    fetchQuestions,
    setUserAnswer,
    submitAnswer,
    nextQuestion,
    showHint,
    resetDictation
  } = useDictationStore();

  const [isPlaying, setIsPlaying] = useState(false);

  // 页面加载时获取题目
  useEffect(() => {
    if (questions.length === 0) {
      fetchQuestions(undefined, 10);
    }
  }, [fetchQuestions, questions.length]);

  // 语音合成播放单词
  const playAudio = useCallback(() => {
    if (!currentQuestion) return;
    
    if ('speechSynthesis' in window) {
      setIsPlaying(true);
      const utterance = new SpeechSynthesisUtterance(currentQuestion.correct_answer);
      utterance.lang = 'en-US';
      utterance.rate = 0.8;
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      window.speechSynthesis.speak(utterance);
    }
  }, [currentQuestion]);

  // 自动播放第一遍
  useEffect(() => {
    if (currentQuestion && !hasAnswered) {
      const timer = setTimeout(() => {
        playAudio();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [currentQuestion, hasAnswered, playAudio]);

  // 处理提交
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAnswer.trim() || hasAnswered) return;
    submitAnswer();
  };

  // 自动进入下一题
  useEffect(() => {
    if (hasAnswered && !isComplete && currentQuestionIndex < questions.length - 1) {
      const timer = setTimeout(() => {
        nextQuestion();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [hasAnswered, isComplete, currentQuestionIndex, questions.length, nextQuestion]);

  // 获取提示文本
  const getHintText = () => {
    if (!currentQuestion) return '';
    const word = currentQuestion.correct_answer;
    
    switch (hintLevel) {
      case 1:
        return `首字母: ${word[0].toUpperCase()}`;
      case 2:
        return `首字母: ${word[0].toUpperCase()} | 共 ${word.length} 个字母`;
      case 3:
        return `提示: ${word.substring(0, Math.ceil(word.length / 2))}...`;
      default:
        return '';
    }
  };

  // 计算音节数（简化版）
  const getSyllableCount = (word: string) => {
    const vowels = word.match(/[aeiouy]/gi);
    return vowels ? vowels.length : 0;
  };

  if (isComplete && result) {
    return (
      <div className="dictation-page">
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
            <Link to="/quiz" className="nav-link">测验</Link>
            <Link to="/profile" className="nav-link">我的</Link>
          </div>
          <div className="nav-user">
            <span className="username">{user?.username}</span>
            <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
          </div>
        </nav>

        <div className="dictation-result">
          <div className="result-card">
            <div className="result-icon">🎯</div>
            <h2>听写完成！</h2>
            
            <div className="result-score">
              <span className="score-value">{result.summary.score}</span>
              <span className="score-label">分</span>
            </div>

            <div className="result-stats">
              <div className="stat-item">
                <span className="stat-value">{result.summary.total}</span>
                <span className="stat-label">总题数</span>
              </div>
              <div className="stat-item correct">
                <span className="stat-value">{result.summary.correct}</span>
                <span className="stat-label">正确</span>
              </div>
              <div className="stat-item wrong">
                <span className="stat-value">{result.summary.wrong}</span>
                <span className="stat-label">错误</span>
              </div>
            </div>

            {result.wrong_words.length > 0 && (
              <div className="wrong-words-section">
                <h3>📖 需要加强的单词</h3>
                <div className="wrong-words-list">
                  {result.wrong_words.map((word) => (
                    <div key={word.word_id} className="wrong-word-item">
                      <span className="word-text">{word.word}</span>
                      <span className="word-definition">{word.definition}</span>
                      <span className="your-answer">你的答案: {word.your_answer || '(未作答)'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.review_schedule && (
              <div className="review-schedule">
                <h3>⏰ 建议复习时间</h3>
                <div className="schedule-list">
                  {result.review_schedule.map((item, index) => (
                    <div key={index} className="schedule-item">
                      <span className="schedule-label">{item.label}</span>
                      <span className="schedule-time">
                        {new Date(item.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="result-actions">
              <button className="btn btn-primary" onClick={() => { resetDictation(); fetchQuestions(undefined, 10); }}>
                🔄 再听写一次
              </button>
              <Link to="/dashboard" className="btn btn-secondary">
                🏠 返回首页
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dictation-page">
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
          <Link to="/quiz" className="nav-link">测验</Link>
          <Link to="/profile" className="nav-link">我的</Link>
        </div>
        <div className="nav-user">
          <span className="username">{user?.username}</span>
          <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
        </div>
      </nav>

      <div className="dictation-content">
        {/* 进度条 */}
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
          />
          <span className="progress-text">
            {currentQuestionIndex + 1} / {questions.length}
          </span>
        </div>

        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>加载中...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p>{error}</p>
            <button onClick={() => fetchQuestions()}>重试</button>
          </div>
        ) : currentQuestion ? (
          <div className="dictation-card">
            {/* 音频播放区域 */}
            <div className="audio-section">
              <button 
                className={`play-btn ${isPlaying ? 'playing' : ''}`}
                onClick={playAudio}
                disabled={isPlaying}
                aria-label="播放发音"
              >
                <span className="play-icon">{isPlaying ? '🔊' : '▶️'}</span>
                <span className="play-text">{isPlaying ? '播放中...' : '点击播放'}</span>
              </button>
              <p className="audio-hint">仔细听，然后拼写出听到的单词</p>
            </div>

            {/* 释义提示 */}
            <div className="definition-section">
              <span className="part-of-speech">{currentQuestion.part_of_speech}</span>
              <p className="definition">{currentQuestion.definition}</p>
            </div>

            {/* 输入区域 */}
            <form onSubmit={handleSubmit} className="input-section">
              <input
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="输入单词拼写..."
                className={`answer-input ${hasAnswered ? (isCorrect ? 'correct' : 'wrong') : ''}`}
                disabled={hasAnswered}
                autoFocus
              />
              
              <div className="input-actions">
                <button type="submit" className="submit-btn" disabled={!userAnswer.trim() || hasAnswered}>
                  提交
                </button>
                <button type="button" className="hint-btn" onClick={showHint} disabled={hintLevel >= 3}>
                  💡 提示 {hintLevel > 0 ? `(${hintLevel}/3)` : ''}
                </button>
              </div>
            </form>

            {/* 提示区域 */}
            {hintLevel > 0 && !hasAnswered && (
              <div className="hint-section">
                <p className="hint-text">{getHintText()}</p>
                {hintLevel >= 2 && (
                  <p className="syllable-hint">
                    音节数: {getSyllableCount(currentQuestion.correct_answer)}
                  </p>
                )}
              </div>
            )}

            {/* 反馈区域 */}
            {hasAnswered && (
              <div className={`feedback-section ${isCorrect ? 'correct' : 'wrong'}`}>
                {isCorrect ? (
                  <>
                    <p className="feedback-text">✓ 拼写正确！</p>
                    <p className="word-display">{currentQuestion.correct_answer}</p>
                  </>
                ) : (
                  <>
                    <p className="feedback-text">💪 别灰心，再接再厉！</p>
                    <p className="word-display">
                      正确答案: <strong>{currentQuestion.correct_answer}</strong>
                    </p>
                    <p className="your-answer-display">
                      你的答案: {userAnswer}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* 下一题提示 */}
            {hasAnswered && currentQuestionIndex < questions.length - 1 && (
              <div className="next-hint">
                自动进入下一题...
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
