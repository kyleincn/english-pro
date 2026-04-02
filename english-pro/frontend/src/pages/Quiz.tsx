import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizStore } from '../stores/quizStore';
import { useAuthStore } from '../stores/authStore';
import './Quiz.css';

export default function Quiz() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    mode,
    questions,
    currentQuestionIndex,
    answers,
    result,
    isLoading,
    error,
    quizStarted,
    quizFinished,
    startQuiz,
    answerQuestion,
    nextQuestion,
    submitQuiz,
    resetQuiz,
    clearError
  } = useQuizStore();

  // 清理状态
  useEffect(() => {
    return () => {
      if (quizFinished) {
        resetQuiz();
      }
    };
  }, [quizFinished, resetQuiz]);

  // 开始测验
  const handleStartQuiz = async (selectedMode: 'choice' | 'spelling') => {
    await startQuiz(selectedMode, undefined, 10);
  };

  // 选择题答题
  const handleChoiceAnswer = (option: string) => {
    if (answers.length > currentQuestionIndex) return; // 已答过
    answerQuestion(option);
    
    // 自动下一题或提交
    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        nextQuestion();
      } else {
        submitQuiz();
      }
    }, 500);
  };

  // 拼写题提交
  const handleSpellingSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (answers.length > currentQuestionIndex) return;
    
    const input = e.currentTarget.elements.namedItem('answer') as HTMLInputElement;
    const answer = input.value.trim();
    if (!answer) return;
    
    answerQuestion(answer);
    input.value = '';
    
    // 自动下一题或提交
    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        nextQuestion();
      } else {
        submitQuiz();
      }
    }, 500);
  };

  // 当前题目
  const currentQuestion = questions[currentQuestionIndex];
  const hasAnswered = answers.length > currentQuestionIndex;
  const currentAnswer = hasAnswered ? answers[currentQuestionIndex] : null;

  // 测验完成，跳转到报告页
  if (quizFinished && result) {
    navigate('/quiz/report', { state: { result } });
    return null;
  }

  return (
    <div className="quiz-page">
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

      <div className="quiz-content">
        {!quizStarted ? (
          /* 测验模式选择 */
          <div className="quiz-start">
            <h1>📝 单词测验</h1>
            <p className="quiz-intro">选择测验模式，检验你的学习成果</p>
            
            {error && (
              <div className="error-message">
                {error}
                <button onClick={clearError}>×</button>
              </div>
            )}

            <div className="quiz-modes">
              <button
                className="mode-card"
                onClick={() => handleStartQuiz('choice')}
                disabled={isLoading}
              >
                <div className="mode-icon">🔘</div>
                <h3>选择题模式</h3>
                <p>看英文选中文释义</p>
                <span className="mode-tag">10道题</span>
              </button>

              <button
                className="mode-card"
                onClick={() => handleStartQuiz('spelling')}
                disabled={isLoading}
              >
                <div className="mode-icon">✏️</div>
                <h3>拼写模式</h3>
                <p>看中文释义写英文</p>
                <span className="mode-tag">10道题</span>
              </button>

              <Link to="/quiz/listening" className="mode-card">
                <div className="mode-icon">🎧</div>
                <h3>听音辨意</h3>
                <p>听发音选择正确释义</p>
                <span className="mode-tag">10道题</span>
              </Link>
            </div>

            {isLoading && (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>正在生成题目...</p>
              </div>
            )}
          </div>
        ) : (
          /* 答题界面 */
          <div className="quiz-session">
            {/* 进度条 */}
            <div className="quiz-progress">
              <div className="progress-info">
                <span>第 {currentQuestionIndex + 1} 题 / 共 {questions.length} 题</span>
                <span>{Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}%</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* 题目区域 */}
            {currentQuestion && (
              <div className="question-card">
                {'options' in currentQuestion ? (
                  /* 选择题 */
                  <div className="choice-question">
                    <div className="word-display">
                      <h2 className="word">{currentQuestion.word}</h2>
                      <span className="phonetic">{currentQuestion.phonetic}</span>
                    </div>
                    <p className="question-text">请选择正确的中文释义：</p>
                    <div className="options-grid">
                      {currentQuestion.options.map((option, index) => {
                        const isSelected = currentAnswer?.user_answer === option;
                        const isCorrect = option === currentQuestion.correct_answer;
                        const showResult = hasAnswered;
                        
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
                            onClick={() => handleChoiceAnswer(option)}
                            disabled={hasAnswered}
                          >
                            <span className="option-label">{String.fromCharCode(65 + index)}</span>
                            <span className="option-text">{option}</span>
                            {showResult && isCorrect && <span className="result-icon">✓</span>}
                            {showResult && isSelected && !isCorrect && <span className="result-icon">✗</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* 拼写题 */
                  <div className="spelling-question">
                    <div className="definition-display">
                      <span className="part-of-speech">{currentQuestion.part_of_speech}</span>
                      <h2 className="definition">{currentQuestion.definition}</h2>
                    </div>
                    <p className="question-text">请根据释义写出英文单词：</p>
                    <form onSubmit={handleSpellingSubmit} className="spelling-form">
                      <input
                        type="text"
                        name="answer"
                        className={`spelling-input ${hasAnswered ? (currentAnswer?.is_correct ? 'correct' : 'wrong') : ''}`}
                        placeholder="输入英文单词..."
                        disabled={hasAnswered}
                        autoFocus
                      />
                      {!hasAnswered && (
                        <button type="submit" className="submit-btn">
                          提交
                        </button>
                      )}
                    </form>
                    {hasAnswered && (
                      <div className={`answer-feedback ${currentAnswer?.user_answer.toLowerCase() === currentQuestion.correct_answer.toLowerCase() ? 'correct' : 'wrong'}`}>
                        {currentAnswer?.user_answer.toLowerCase() === currentQuestion.correct_answer.toLowerCase() ? (
                          <p>✓ 回答正确！</p>
                        ) : (
                          <>
                            <p>💪 别灰心，再接再厉！</p>
                            <p className="correct-answer">正确答案：{currentQuestion.correct_answer}</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 答题状态 */}
            {hasAnswered && currentQuestionIndex < questions.length - 1 && (
              <div className="next-hint">
                自动进入下一题...
              </div>
            )}

            {hasAnswered && currentQuestionIndex === questions.length - 1 && (
              <div className="submit-hint">
                正在提交测验结果...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
