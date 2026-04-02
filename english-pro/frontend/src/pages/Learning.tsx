import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLearningStore } from '../stores/learningStore';
import { useAuthStore } from '../stores/authStore';
import { useVocabularyBookStore } from '../stores/vocabularyBookStore';
import './Learning.css';

export default function Learning() {
  const { user } = useAuthStore();
  const {
    wordsets,
    words,
    currentWordIndex,
    currentWord,
    isFlipped,
    learnedCount,
    isLoading,
    error,
    fetchWordsets,
    setCurrentWordset,
    fetchTodayWords,
    flipCard,
    submitAnswer,
    resetLearning,
    setCurrentWordIndex
  } = useLearningStore();

  const {
    addToVocabularyBook,
    removeFromVocabularyBook,
    checkWordInBook,
    isWordInBook
  } = useVocabularyBookStore();

  const [studyStarted, setStudyStarted] = useState(false);
  const [isInVocabBook, setIsInVocabBook] = useState(false);
  const [vocabActionLoading, setVocabActionLoading] = useState(false);

  useEffect(() => {
    fetchWordsets();
    return () => {
      resetLearning();
    };
  }, [fetchWordsets, resetLearning]);

  // 检查当前单词是否在生词本中
  useEffect(() => {
    const checkVocabStatus = async () => {
      if (currentWord?.id) {
        const inBook = await checkWordInBook(currentWord.id);
        setIsInVocabBook(inBook);
      }
    };
    checkVocabStatus();
  }, [currentWord, checkWordInBook]);

  const handleStartStudy = async (wordset: typeof wordsets[0]) => {
    setCurrentWordset(wordset);
    await fetchTodayWords(wordset.id, 20);
    setStudyStarted(true);
  };

  const handleFlip = () => {
    flipCard();
  };

  const handleAnswer = async (isCorrect: boolean) => {
    await submitAnswer(isCorrect);
  };

  // 添加到生词本
  const handleAddToVocab = async () => {
    if (!currentWord?.id || vocabActionLoading) return;
    setVocabActionLoading(true);
    const success = await addToVocabularyBook(currentWord.id);
    if (success) {
      setIsInVocabBook(true);
    }
    setVocabActionLoading(false);
  };

  // 从生词本移除
  const handleRemoveFromVocab = async () => {
    if (!currentWord?.id || vocabActionLoading) return;
    setVocabActionLoading(true);
    const success = await removeFromVocabularyBook(currentWord.id);
    if (success) {
      setIsInVocabBook(false);
    }
    setVocabActionLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!studyStarted || !currentWord) return;

    switch (e.key) {
      case ' ':
        e.preventDefault();
        handleFlip();
        break;
      case 'ArrowLeft':
        if (isFlipped) {
          handleAnswer(false);
        } else {
          // 导航到上一个单词
          if (currentWordIndex > 0) {
            setCurrentWordIndex(currentWordIndex - 1);
          }
        }
        break;
      case 'ArrowRight':
        if (isFlipped) {
          handleAnswer(true);
        } else {
          // 导航到下一个单词
          if (currentWordIndex < words.length - 1) {
            setCurrentWordIndex(currentWordIndex + 1);
          }
        }
        break;
    }
  };

  // 学习完成
  if (studyStarted && !currentWord && words.length > 0) {
    return (
      <div className="learning-page">
        <a href="#main-content" className="skip-link">跳到主要内容</a>
        <nav className="top-nav">
          <div className="nav-brand">
            <span className="logo">📚</span>
            <span className="brand-name">英进阶</span>
          </div>
          <div className="nav-links">
            <Link to="/dashboard" className="nav-link">首页</Link>
            <Link to="/learning" className="nav-link active">学习</Link>
            <Link to="/review" className="nav-link">复习</Link>
            <Link to="/profile" className="nav-link">我的</Link>
          </div>
          <div className="nav-user">
            <span className="username">{user?.username}</span>
            <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
          </div>
        </nav>

        <div className="learning-content">
          <div className="completion-card">
            <div className="completion-icon">🎉</div>
            <h2>今日学习完成！</h2>
            <p>恭喜你完成了 {learnedCount} 个单词的学习</p>
            <div className="completion-actions">
              <Link to="/review" className="btn-primary">
                去复习
              </Link>
              <Link to="/dashboard" className="btn-secondary">
                返回首页
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="learning-page" onKeyDown={handleKeyDown} tabIndex={0}>
      <a href="#main-content" className="skip-link">跳到主要内容</a>
      {/* 顶部导航 */}
      <nav className="top-nav">
        <div className="nav-brand">
          <span className="logo">📚</span>
          <span className="brand-name">英进阶</span>
        </div>
        <div className="nav-links">
          <Link to="/dashboard" className="nav-link">首页</Link>
          <Link to="/learning" className="nav-link active">学习</Link>
          <Link to="/review" className="nav-link">复习</Link>
          <Link to="/quiz" className="nav-link">测验</Link>
          <Link to="/profile" className="nav-link">我的</Link>
        </div>
        <div className="nav-user">
          <span className="username">{user?.username}</span>
          <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
        </div>
      </nav>

      <div className="learning-content">
        {!studyStarted ? (
          // 选择词库界面
          <div className="wordset-selection">
            <h1>选择词库开始学习</h1>
            <p className="subtitle">选择适合你的词库，开始今天的学习之旅</p>

            {isLoading ? (
              <div className="loading">加载中...</div>
            ) : error ? (
              <div className="error">{error}</div>
            ) : (
              <div className="wordset-grid">
                {wordsets.map((wordset) => (
                  <div
                    key={wordset.id}
                    className="wordset-card"
                    onClick={() => handleStartStudy(wordset)}
                  >
                    <div className="wordset-header">
                      <h3>{wordset.name}</h3>
                      <span className={`difficulty-badge ${wordset.difficulty}`}>
                        {wordset.difficulty === 'easy' ? '简单' : 
                         wordset.difficulty === 'medium' ? '中等' : '困难'}
                      </span>
                    </div>
                    <p className="wordset-desc">{wordset.description}</p>
                    <div className="wordset-stats">
                      <span>📖 {wordset.word_count} 词</span>
                      <span className="category">{wordset.category}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          // 学习界面
          <div className="study-area">
            {/* 进度条 */}
            <div className="progress-section">
              <div className="progress-info">
                <span>学习进度</span>
                <span>{currentWordIndex + 1} / {words.length}</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${((currentWordIndex + 1) / words.length) * 100}%` }}
                />
              </div>
            </div>

            {/* 闪卡 */}
            {currentWord && (
              <div
                className={`flashcard ${isFlipped ? 'flipped' : ''}`}
                onClick={handleFlip}
              >
                <div className="flashcard-inner">
                  {/* 正面 - 单词 */}
                  <div className="flashcard-front">
                    <div className="word-display">
                      <h2 className="word">{currentWord.word}</h2>
                      {currentWord.phonetic && (
                        <p className="phonetic">{currentWord.phonetic}</p>
                      )}
                    </div>
                    <p className="flip-hint">点击或按空格查看释义</p>
                  </div>

                  {/* 背面 - 释义 */}
                  <div className="flashcard-back">
                    <div className="definition-section">
                      <span className="part-of-speech">{currentWord.part_of_speech}</span>
                      <h3 className="definition">{currentWord.definition}</h3>
                    </div>

                    {/* 词根词缀 */}
                    {(currentWord.root || currentWord.prefix || currentWord.suffix) && (
                      <div className="morphology">
                        <h4>📖 词根词缀</h4>
                        <div className="morphology-content">
                          {currentWord.prefix && (
                            <span className="morph-item prefix">
                              {currentWord.prefix} (前缀)
                            </span>
                          )}
                          {currentWord.root && (
                            <span className="morph-item root">
                              {currentWord.root} (词根)
                            </span>
                          )}
                          {currentWord.suffix && (
                            <span className="morph-item suffix">
                              {currentWord.suffix} (后缀)
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 例句 */}
                    {currentWord.example && (
                      <div className="example">
                        <h4>💬 例句</h4>
                        <p className="example-en">{currentWord.example}</p>
                        {currentWord.example_translation && (
                          <p className="example-cn">{currentWord.example_translation}</p>
                        )}
                      </div>
                    )}

                    {/* 生词本按钮 */}
                    <div className="vocab-book-action">
                      {isInVocabBook ? (
                        <button
                          className="btn-remove-vocab"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveFromVocab();
                          }}
                          disabled={vocabActionLoading}
                        >
                          <span>⭐</span>
                          <span>已收藏</span>
                        </button>
                      ) : (
                        <button
                          className="btn-add-vocab"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToVocab();
                          }}
                          disabled={vocabActionLoading}
                        >
                          <span>☆</span>
                          <span>加入生词本</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 操作按钮 */}
            {isFlipped && (
              <div className="action-buttons">
                <button
                  className="btn-unknown"
                  onClick={() => handleAnswer(false)}
                >
                  <span className="btn-icon">😵</span>
                  <span>不认识</span>
                  <span className="shortcut">←</span>
                </button>
                <button
                  className="btn-known"
                  onClick={() => handleAnswer(true)}
                >
                  <span className="btn-icon">😊</span>
                  <span>认识</span>
                  <span className="shortcut">→</span>
                </button>
              </div>
            )}

            {/* 快捷键提示 */}
            <div className="shortcuts-hint">
              <span>空格: 翻转卡片</span>
              <span>←: 不认识</span>
              <span>→: 认识</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
