/**
 * 挑战结果页面
 */
import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import * as challengeService from '../services/challenges';
import './ChallengeResult.css';

const ChallengeResult: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState<challengeService.Challenge | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const data = await challengeService.getChallengeDetail(parseInt(id));
        setChallenge(data);
      } catch (error) {
        console.error('获取挑战详情失败:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [id]);
  
  const isWinner = challenge?.winner_id === 1; // TODO: 替换为当前用户ID
  const isLoser = challenge?.status === 'completed' && challenge?.winner_id && challenge.winner_id !== 1;
  const isDraw = false; // TODO: 根据实际逻辑判断
  
  if (isLoading) {
    return (
      <div className="app-container">
        <div className="loading-container">
          <div className="loading-spinner">⚔️</div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }
  
  if (!challenge) {
    return (
      <div className="app-container">
        <header className="top-nav">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <span>←</span>
          </button>
          <h1 className="nav-title">⚔️ 挑战结果</h1>
          <div style={{ width: 36 }} />
        </header>
        <div className="empty-container">
          <p>挑战不存在</p>
          <Link to="/challenges" className="back-link">返回挑战列表</Link>
        </div>
      </div>
    );
  }
  
  return (
    <div className="app-container">
      {/* 顶部导航 */}
      <header className="top-nav">
        <button className="back-btn" onClick={() => navigate('/challenges')}>
          <span>←</span>
        </button>
        <h1 className="nav-title">⚔️ 挑战结果</h1>
        <div style={{ width: 36 }} />
      </header>

      {/* 结果展示 */}
      <main className="main-content">
        <section className={`result-section ${isWinner ? 'victory' : isLoser ? 'defeat' : 'draw'}`}>
          <div className="result-icon">
            {isWinner ? '🏆' : isLoser ? '😢' : '🤝'}
          </div>
          <h2 className="result-title">
            {isWinner ? '胜利！' : isLoser ? '惜败' : '平局'}
          </h2>
          <p className="result-subtitle">
            {isWinner
              ? '恭喜你赢得了这场挑战！'
              : isLoser
              ? '下次再接再厉！'
              : '旗鼓相当！'}
          </p>
        </section>

        {/* 对战详情 */}
        <section className="battle-card">
          <div className="battle-type">
            <span className="type-icon">
              {challenge.period_type === 'daily' ? '📅' : '📆'}
            </span>
            <span className="type-label">
              {challenge.period_type === 'daily' ? '日挑战' : '周挑战'}
            </span>
          </div>

          <div className="players-comparison">
            <div className={`player winner ${challenge.winner_id === challenge.challenger_id ? '' : 'loser'}`}>
              <div className="player-avatar">
                {challenge.challenger?.username?.[0] || '你'}
              </div>
              <span className="player-name">
                {challenge.challenger?.username || '挑战者'}
              </span>
              <span className="player-score">
                {challenge.challenger_progress || 0}
              </span>
              <span className="score-label">词</span>
            </div>

            <div className="vs-badge">VS</div>

            <div className={`player ${challenge.winner_id === challenge.challenged_id ? '' : 'loser'}`}>
              <div className="player-avatar">
                {challenge.challenged?.username?.[0] || '对'}
              </div>
              <span className="player-name">
                {challenge.challenged?.username || '应战者'}
              </span>
              <span className="player-score">
                {challenge.challenged_progress || 0}
              </span>
              <span className="score-label">词</span>
            </div>
          </div>

          <div className="battle-stats">
            <div className="stat-row">
              <span className="stat-label">目标</span>
              <span className="stat-value">{challenge.goal} 词</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">奖励</span>
              <span className="stat-value reward">
                🏆 +{challenge.reward_xp} XP
              </span>
            </div>
          </div>
        </section>

        {/* 操作按钮 */}
        <section className="action-section">
          <Link to="/challenges" className="action-btn primary">
            返回挑战列表
          </Link>
          <Link to="/friends" className="action-btn secondary">
            再战一局
          </Link>
        </section>
      </main>
    </div>
  );
};

export default ChallengeResult;
