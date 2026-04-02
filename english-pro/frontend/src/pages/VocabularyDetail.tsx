import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import './VocabularyDetail.css';

interface Word {
  id: number;
  word: string;
  pos: string;
  meaning: string;
  added_at: string;
}

interface VocabularyListDetail {
  id: number;
  name: string;
  description: string;
  word_count: number;
  is_public: boolean;
  created_at: string;
  words: Word[];
}

interface ToastState {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'info';
}

const VocabularyDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [listDetail, setListDetail] = useState<VocabularyListDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingWordId, setDeletingWordId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>({ show: false, message: '', type: 'info' });

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  useEffect(() => {
    if (id) {
      fetchListDetail();
    }
  }, [id]);

  const fetchListDetail = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/${id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setListDetail(data.data);
      } else {
        showToast(data.message || '获取词汇表详情失败', 'error');
      }
    } catch (error) {
      console.error('获取词汇表详情失败:', error);
      showToast('获取词汇表详情失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleDeleteWord = async (wordId: number) => {
    if (!confirm('确定要删除这个单词吗？')) return;

    setDeletingWordId(wordId);
    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/${id}/words/${wordId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();
      if (data.success) {
        fetchListDetail();
        showToast('单词已删除', 'success');
      } else {
        showToast(data.message || '删除失败', 'error');
      }
    } catch (error) {
      console.error('删除单词失败:', error);
      showToast('删除单词失败', 'error');
    } finally {
      setDeletingWordId(null);
    }
  };

  const filteredWords = listDetail?.words.filter(word => 
    word.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
    word.meaning.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  if (loading) {
    return (
      <div className="vocabulary-detail-page">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (!listDetail) {
    return (
      <div className="vocabulary-detail-page">
        <div className="error-state">
          <div className="error-icon">❌</div>
          <h3>词汇表不存在</h3>
          <p>无法找到该词汇表，可能已被删除或您没有访问权限。</p>
          <button className="btn btn-primary" onClick={() => navigate('/vocabulary')}>
            返回词汇表列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="vocabulary-detail-page">
      {/* 导航栏 */}
      <nav className="detail-navbar">
        <div className="nav-container">
          <div className="nav-left">
            <button className="nav-back" onClick={() => navigate('/vocabulary')}>
              ← 返回
            </button>
            <h1>{listDetail.name}</h1>
          </div>
          <div className="nav-right">
            <Link to={`/study/${listDetail.id}`} className="btn btn-primary">
              开始学习
            </Link>
          </div>
        </div>
      </nav>

      {/* 词汇表信息 */}
      <div className="detail-header">
        <div className="header-content">
          <div className="list-info">
            <p className="list-description">{listDetail.description || '暂无描述'}</p>
            <div className="list-meta">
              <span className="meta-item">
                <span className="meta-label">单词数：</span>
                <span className="meta-value">{listDetail.word_count}</span>
              </span>
              <span className="meta-item">
                <span className="meta-label">创建时间：</span>
                <span className="meta-value">{new Date(listDetail.created_at).toLocaleDateString()}</span>
              </span>
              <span className={`meta-badge ${listDetail.is_public ? 'public' : 'private'}`}>
                {listDetail.is_public ? '公开' : '私有'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 搜索栏 */}
      <div className="search-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="搜索单词或释义..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-search" onClick={() => setSearchTerm('')}>
              ×
            </button>
          )}
        </div>
        <span className="word-count">
          共 {filteredWords.length} 个单词
        </span>
      </div>

      {/* 单词列表 */}
      <div className="words-section">
        {filteredWords.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📖</div>
            <h3>{searchTerm ? '没有找到匹配的单词' : '词汇表为空'}</h3>
            <p>{searchTerm ? '请尝试其他搜索词' : '该词汇表还没有添加任何单词'}</p>
          </div>
        ) : (
          <div className="words-list">
            {filteredWords.map((word, index) => (
              <div key={word.id} className="word-item">
                <div className="word-number">{index + 1}</div>
                <div className="word-content">
                  <div className="word-header">
                    <h3 className="word-text">{word.word}</h3>
                    <span className="word-pos">{word.pos}</span>
                  </div>
                  <p className="word-meaning">{word.meaning}</p>
                </div>
                <div className="word-actions">
                  <button 
                    className="btn-delete"
                    onClick={() => handleDeleteWord(word.id)}
                    disabled={deletingWordId === word.id}
                  >
                    {deletingWordId === word.id ? '...' : '🗑️'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Toast 提示 */}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type}`}>
        {toast.message}
      </div>
    </div>
  );
};

export default VocabularyDetail;