import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import './ListeningQuiz.css';

// 听音辨意题目接口
interface ListeningQuestion {
  word_id: number;
  word: string;
  phonetic: string;
  options: string[];
  correct: number; // 正确选项索引 (0-3)
}

// 模拟题库数据
const MOCK_QUESTIONS: ListeningQuestion[] = [
  {
    word_id: 1,
    word: 'challenge',
    phonetic: '/ˈtʃælɪndʒ/',
    options: ['挑战，难题', '机会，时机', '环境，周围情况', '优秀的，极好的'],
    correct: 0
  },
  {
    word_id: 2,
    word: 'opportunity',
    phonetic: '/ˌɒpəˈtjuːnəti/',
    options: ['挑战，难题', '机会，时机', '责任，义务', '解决方案'],
    correct: 1
  },
  {
    word_id: 3,
    word: 'environment',
    phonetic: '/ɪnˈvaɪrənmənt/',
    options: ['发展，开发', '优秀的，极好的', '环境，周围情况', '经验，经历'],
    correct: 2
  },
  {
    word_id: 4,
    word: 'excellent',
    phonetic: '/ˈeksələnt/',
    options: ['优秀的，极好的', '充足的，丰富的', '有价值的', '复杂的'],
    correct: 0
  },
  {
    word_id: 5,
    word: 'accomplish',
    phonetic: '/əˈkɒmplɪʃ/',
    options: ['承认，认可', '伴随，陪伴', '完成，实现', '积累，积聚'],
    correct: 2
  },
  {
    word_id: 6,
    word: 'demonstrate',
    phonetic: '/ˈdemənstreɪt/',
    options: ['要求，请求', '展示，演示', '交付，递送', '决定，决心'],
    correct: 1
  },
  {
    word_id: 7,
    word: 'significance',
    phonetic: '/sɪɡˈnɪfɪkəns/',
    options: ['信号，标志', '签名，签署', '意义，重要性', '沉默，寂静'],
    correct: 2
  },
  {
    word_id: 8,
    word: 'comprehensive',
    phonetic: '/ˌkɒmprɪˈhensɪv/',
    options: ['竞争的，比赛的', '综合的，全面的', '强制的，义务的', '承诺的，承担的'],
    correct: 1
  },
  {
    word_id: 9,
    word: 'implement',
    phonetic: '/ˈɪmplɪment/',
    options: ['暗示，暗示', '进口，输入', '改进，改善', '实施，执行'],
    correct: 3
  },
  {
    word_id: 10,
    word: 'perspective',
    phonetic: '/pəˈspektɪv/',
    options: ['透视的，远景的', '说服，劝说', '坚持，持续', '观点，视角'],
    correct: 3
  }
];

export default function ListeningQuiz() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // 状态管理
  const [questions] = useState<ListeningQuestion[]>(MOCK_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [currentAccent, setCurrentAccent] = useState<'us' | 'uk'>('us');
  const [playSpeed, setPlaySpeed] = useState(1);
  const [showQuitModal, setShowQuitModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const startTime = Date.now();

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  // 播放发音
  const playAudio = useCallback(() => {
    if (answered || !currentQuestion) return;

    setIsPlaying(true);

    if ('speechSynthesis' in window) {
      // 取消之前的语音
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(currentQuestion.word);
      utterance.lang = currentAccent === 'us' ? 'en-US' : 'en-GB';
      utterance.rate = playSpeed;

      utterance.onend = () => {
        setIsPlaying(false);
      };

      utterance.onerror = () => {
        setIsPlaying(false);
      };

      window.speechSynthesis.speak(utterance);
    } else {
      // 浏览器不支持语音合成，延迟后停止动画
      setTimeout(() => setIsPlaying(false), 800);
    }
  }, [currentQuestion, answered, currentAccent, playSpeed]);

  // 初始化时自动播放发音
  useEffect(() => {
    setTimeout(() => playAudio(), 500);
  }, [currentIndex]);

  // 组件卸载时取消语音
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // 选择选项
  const handleSelectOption = (index: number) => {
    if (answered) return;

    setAnswered(true);
    setSelectedOption(index);

    const isCorrect = index === currentQuestion.correct;

    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      setScore(prev => prev + 10);
    }

    // 停止播放
    setIsPlaying(false);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  // 下一题
  const handleNextQuestion = () => {
    if (isLastQuestion) {
      // 完成测验
      setShowResultModal(true);
    } else {
      setCurrentIndex(prev => prev + 1);
      setAnswered(false);
      setSelectedOption(null);
    }
  };

  // 退出测验
  const handleQuit = () => {
    setShowQuitModal(true);
  };

  const confirmQuit = () => {
    navigate('/quiz');
  };

  // 重新测验
  const handleRetry = () => {
    setCurrentIndex(0);
    setScore(0);
    setCorrectCount(0);
    setAnswered(false);
    setSelectedOption(null);
    setShowResultModal(false);
  };

  // 查看报告
  const handleViewReport = () => {
    navigate('/quiz/report', {
      state: {
        result: {
          message: '测验完成',
          quiz_id: Date.now(),
          summary: {
            total: questions.length,
            correct: correctCount,
            wrong: questions.length - correctCount,
            score: Math.round((correctCount / questions.length) * 100)
          },
          wrong_words: []
        }
      }
    });
  };

  // 计算进度百分比
  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);

  // 计算结果
  const resultScore = Math.round((correctCount / questions.length) * 100);
  const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
  const elapsedMinutes = Math.floor(elapsedTime / 60);
  const elapsedSeconds = elapsedTime % 60;
  const timeStr = elapsedMinutes > 0 ? `${elapsedMinutes}:${elapsedSeconds.toString().padStart(2, '0')}` : `${elapsedSeconds}秒`;

  // 评价标签
  let resultIcon = '🎉';
  let resultLabel = '表现不错！';
  let resultTip = '建议重点关注错题单词的发音规律';

  if (resultScore >= 90) {
    resultIcon = '🏆';
    resultLabel = '太棒了！';
    resultTip = '听音辨意能力优秀，继续保持！';
  } else if (resultScore >= 70) {
    resultIcon = '🎉';
    resultLabel = '表现不错！';
    resultTip = '建议重点关注错题单词的发音规律';
  } else if (resultScore >= 50) {
    resultIcon = '💪';
    resultLabel = '继续加油！';
    resultTip = '多练习听音辨意，注意区分相似发音';
  } else {
    resultIcon = '📖';
    resultLabel = '需要更多练习';
    resultTip = '建议先复习单词发音，再进行听音测验';
  }

  // 选项标签
  const optionLabels = ['A', 'B', 'C', 'D'];

  return (
    <div className="listening-quiz-page">
      {/* 跳过导航链接 */}
      <a href="#main-content" className="skip-link">跳到主要内容</a>

      {/* 导航栏 */}
      <nav className="navbar" role="navigation" aria-label="主导航栏">
        <div className="nav-container">
          <div className="nav-left">
            <button className="back-btn" onClick={handleQuit} aria-label="退出测验">
              <span className="material-icons" aria-hidden="true">close</span>
              <span>退出</span>
            </button>
            <div className="logo">
              <span className="logo-icon" aria-hidden="true">🎧</span>
              <span className="logo-text">听音辨意</span>
            </div>
          </div>
          <div className="nav-right">
            {/* 进度指示器 */}
            <div className="progress-info">
              <span className="progress-text" aria-live="polite">
                第 <span id="current-q">{currentIndex + 1}</span>/<span id="total-q">{questions.length}</span> 题
              </span>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progressPercent}%` }}
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                ></div>
              </div>
            </div>
            {/* 计分 */}
            <div className="score-badge" aria-label="当前得分">
              <span className="material-icons" aria-hidden="true">emoji_events</span>
              <span id="score-display">{score}</span>
            </div>
          </div>
        </div>
      </nav>

      {/* 主内容区 */}
      <main className="main-content" id="main-content">
        <div className="content-wrapper">
          {/* 测验卡片 */}
          <article className="quiz-card" role="main" aria-label="听音辨意测验题目">
            {/* 题目提示 */}
            <div className="question-prompt">
              <span className="prompt-icon" aria-hidden="true">👂</span>
              <span>听发音，选择正确的中文释义</span>
            </div>

            {/* 发音播放区域 */}
            <div className="play-area" aria-label="发音播放区域">
              {/* 口音切换 */}
              <div className="accent-switch">
                <button
                  className={`accent-btn ${currentAccent === 'us' ? 'active' : ''}`}
                  onClick={() => setCurrentAccent('us')}
                  aria-label="切换为美式发音"
                  aria-pressed={currentAccent === 'us'}
                >
                  🇺🇸 美式
                </button>
                <button
                  className={`accent-btn ${currentAccent === 'uk' ? 'active' : ''}`}
                  onClick={() => setCurrentAccent('uk')}
                  aria-label="切换为英式发音"
                  aria-pressed={currentAccent === 'uk'}
                >
                  🇬🇧 英式
                </button>
              </div>

              {/* 大播放按钮 */}
              <div className="play-btn-wrapper">
                <button
                  className={`play-btn ${isPlaying ? 'playing' : ''}`}
                  onClick={playAudio}
                  aria-label="播放发音"
                >
                  <span className="play-btn-ring"></span>
                  <span className="play-btn-ring delay-1"></span>
                  <span className="play-btn-ring delay-2"></span>
                  <span className="material-icons play-icon" aria-hidden="true">volume_up</span>
                </button>
                <p className="play-hint">点击播放发音</p>
              </div>

              {/* 速度控制 */}
              <div className="speed-control">
                <span className="speed-label">语速：</span>
                <button
                  className={`speed-btn ${playSpeed === 0.75 ? 'active' : ''}`}
                  onClick={() => setPlaySpeed(0.75)}
                >
                  0.75x
                </button>
                <button
                  className={`speed-btn ${playSpeed === 1 ? 'active' : ''}`}
                  onClick={() => setPlaySpeed(1)}
                >
                  1x
                </button>
                <button
                  className={`speed-btn ${playSpeed === 1.25 ? 'active' : ''}`}
                  onClick={() => setPlaySpeed(1.25)}
                >
                  1.25x
                </button>
              </div>
            </div>

            {/* 选项列表 */}
            <div className="options-list" role="list" aria-label="选项列表">
              {currentQuestion.options.map((option, index) => {
                const isSelected = selectedOption === index;
                const isCorrect = index === currentQuestion.correct;
                const showResult = answered;

                let buttonClass = 'option-btn';
                if (showResult) {
                  if (isCorrect) buttonClass += ' correct';
                  else if (isSelected) buttonClass += ' wrong';
                } else if (isSelected) {
                  buttonClass += ' selected';
                }

                return (
                  <button
                    key={index}
                    className={buttonClass}
                    onClick={() => handleSelectOption(index)}
                    disabled={answered}
                    role="listitem"
                    aria-label={`选项${optionLabels[index]}: ${option}`}
                  >
                    <span className="option-label">{optionLabels[index]}</span>
                    <span className="option-text">{option}</span>
                  </button>
                );
              })}
            </div>

            {/* 反馈区域 */}
            {answered && (
              <div
                className={`feedback-area show ${selectedOption === currentQuestion.correct ? 'success' : 'error'}`}
                aria-live="assertive"
                aria-atomic="true"
              >
                <div className="feedback-icon">
                  {selectedOption === currentQuestion.correct ? '✓' : '✗'}
                </div>
                <div className="feedback-content">
                  <div className="feedback-text">
                    {selectedOption === currentQuestion.correct ? '回答正确！' : '回答错误'}
                  </div>
                  <div className="feedback-word">
                    {currentQuestion.word} <span className="phonetic">{currentQuestion.phonetic}</span>
                  </div>
                  <div className="feedback-detail">
                    {currentQuestion.options[currentQuestion.correct]}
                  </div>
                </div>
              </div>
            )}

            {/* 操作按钮 */}
            <div className="action-buttons">
              {answered && (
                <button
                  className="btn-next"
                  onClick={handleNextQuestion}
                  aria-label={isLastQuestion ? '查看结果' : '下一题'}
                >
                  <span>{isLastQuestion ? '查看结果' : '下一题'}</span>
                  <span className="material-icons" aria-hidden="true">
                    {isLastQuestion ? 'assessment' : 'arrow_forward'}
                  </span>
                </button>
              )}
            </div>
          </article>

          {/* 快捷键提示 */}
          <aside className="shortcuts" aria-label="快捷键提示">
            <h3 className="shortcuts-title">
              <span className="material-icons" aria-hidden="true">keyboard</span>
              快捷键
            </h3>
            <div className="shortcut-item">
              <kbd>Space</kbd>
              <span>播放发音</span>
            </div>
            <div className="shortcut-item">
              <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd>
              <span>选择选项</span>
            </div>
            <div className="shortcut-item">
              <kbd>Enter</kbd>
              <span>下一题</span>
            </div>
            <div className="shortcut-item">
              <kbd>A</kbd>
              <span>切换美式</span>
            </div>
            <div className="shortcut-item">
              <kbd>B</kbd>
              <span>切换英式</span>
            </div>
            <div className="shortcut-item">
              <kbd>Esc</kbd>
              <span>退出测验</span>
            </div>
          </aside>
        </div>
      </main>

      {/* 退出确认模态框 */}
      {showQuitModal && (
        <div
          className="modal active"
          role="dialog"
          aria-labelledby="quit-modal-title"
          aria-modal="true"
        >
          <div className="modal-overlay" onClick={() => setShowQuitModal(false)}></div>
          <div className="modal-content">
            <div className="modal-icon" aria-hidden="true">⚠️</div>
            <h2 className="modal-title" id="quit-modal-title">确认退出</h2>
            <div className="modal-body">
              <p>退出后当前进度将不会保存，确定要退出吗？</p>
              <div className="modal-stats">
                <div className="modal-stat">
                  <span className="modal-stat-value">{answered ? currentIndex + 1 : currentIndex}</span>
                  <span className="modal-stat-label">已答</span>
                </div>
                <div className="modal-stat">
                  <span className="modal-stat-value">{correctCount}</span>
                  <span className="modal-stat-label">正确</span>
                </div>
                <div className="modal-stat">
                  <span className="modal-stat-value">{questions.length - (answered ? currentIndex + 1 : currentIndex)}</span>
                  <span className="modal-stat-label">剩余</span>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-modal-cancel" onClick={() => setShowQuitModal(false)}>
                继续测验
              </button>
              <button className="btn-modal-confirm" onClick={confirmQuit}>
                退出
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 测验完成模态框 */}
      {showResultModal && (
        <div
          className="modal active"
          role="dialog"
          aria-labelledby="result-modal-title"
          aria-modal="true"
        >
          <div className="modal-overlay"></div>
          <div className="modal-content result-content">
            <div className="result-icon" aria-hidden="true">{resultIcon}</div>
            <h2 className="modal-title" id="result-modal-title">测验完成！</h2>
            <div className="modal-body">
              <div className="result-score">
                <div className="score-circle">
                  <span className="score-number">{resultScore}</span>
                  <span className="score-unit">分</span>
                </div>
                <p className="score-label">{resultLabel}</p>
              </div>
              <div className="result-details">
                <div className="result-detail-item">
                  <span className="detail-label">总题数</span>
                  <span className="detail-value">{questions.length}</span>
                </div>
                <div className="result-detail-item">
                  <span className="detail-label">正确数</span>
                  <span className="detail-value correct">{correctCount}</span>
                </div>
                <div className="result-detail-item">
                  <span className="detail-label">错误数</span>
                  <span className="detail-value wrong">{questions.length - correctCount}</span>
                </div>
                <div className="result-detail-item">
                  <span className="detail-label">用时</span>
                  <span className="detail-value">{timeStr}</span>
                </div>
              </div>
              <div className="result-tip">
                <span className="material-icons" aria-hidden="true">lightbulb</span>
                <span>{resultTip}</span>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-modal-secondary" onClick={handleRetry}>
                重新测验
              </button>
              <button className="btn-modal-primary" onClick={handleViewReport}>
                查看报告
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
