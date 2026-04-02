import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import './VocabularyList.css';

interface VocabularyListItem {
  id: number;
  name: string;
  description: string;
  word_count: number;
  is_public: boolean;
  created_at: string;
}

interface PresetList {
  id: string;
  name: string;
  description: string;
  wordCount: number;
  category: string;
}

interface ToastState {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'info';
}

const VocabularyList: React.FC = () => {
  const [userLists, setUserLists] = useState<VocabularyListItem[]>([]);
  const [presetLists, setPresetLists] = useState<PresetList[]>([]);
  const [activeTab, setActiveTab] = useState<'my' | 'preset'>('my');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<PresetList | null>(null);
  const [editingList, setEditingList] = useState<VocabularyListItem | null>(null);
  const [newListName, setNewListName] = useState('');
  const [newListDesc, setNewListDesc] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [deletingListId, setDeletingListId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>({ show: false, message: '', type: 'info' });

  const { user } = useAuthStore();

  // Toast提示
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  useEffect(() => {
    fetchVocabularyLists();
    fetchPresetLists();
  }, []);

  const fetchVocabularyLists = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setUserLists(data.data);
      }
    } catch (error) {
      console.error('获取词汇表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPresetLists = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/preset/list`);
      const data = await response.json();
      if (data.success) {
        setPresetLists(data.data);
      }
    } catch (error) {
      console.error('获取预设词汇表失败:', error);
    }
  };

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  const handleCreateList = async () => {
    if (!newListName.trim()) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          name: newListName,
          description: newListDesc
        })
      });

      const data = await response.json();
      if (data.success) {
        setShowCreateModal(false);
        setNewListName('');
        setNewListDesc('');
        fetchVocabularyLists();
        showToast('词汇表创建成功', 'success');
      } else {
        showToast(data.message || '创建失败', 'error');
      }
    } catch (error) {
      console.error('创建词汇表失败:', error);
      showToast('创建词汇表失败', 'error');
    }
  };

  const handleEditClick = (list: VocabularyListItem) => {
    setEditingList(list);
    setNewListName(list.name);
    setNewListDesc(list.description || '');
    setShowEditModal(true);
  };

  const handleUpdateList = async () => {
    if (!editingList || !newListName.trim()) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/${editingList.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          name: newListName,
          description: newListDesc
        })
      });

      const data = await response.json();
      if (data.success) {
        setShowEditModal(false);
        setEditingList(null);
        setNewListName('');
        setNewListDesc('');
        fetchVocabularyLists();
        showToast('词汇表更新成功', 'success');
      } else {
        showToast(data.message || '更新失败', 'error');
      }
    } catch (error) {
      console.error('更新词汇表失败:', error);
      showToast('更新词汇表失败', 'error');
    }
  };

  const handleImportVocabulary = async () => {
    if (!importFile) return;

    setImporting(true);
    setImportProgress(0);
    
    // 模拟进度更新
    const progressInterval = setInterval(() => {
      setImportProgress(prev => {
        if (prev >= 90) return prev;
        return prev + Math.random() * 15;
      });
    }, 300);

    const formData = new FormData();
    formData.append('file', importFile);
    formData.append('listName', newListName || `导入词汇表 ${new Date().toLocaleDateString()}`);

    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/import`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      clearInterval(progressInterval);
      setImportProgress(100);

      const data = await response.json();
      if (data.success) {
        showToast(`成功导入 ${data.data.wordsImported} 个词汇！`, 'success');
        setShowImportModal(false);
        setImportFile(null);
        setNewListName('');
        fetchVocabularyLists();
      } else {
        showToast(data.message || '导入失败', 'error');
      }
    } catch (error) {
      clearInterval(progressInterval);
      console.error('导入失败:', error);
      showToast('导入失败，请检查文件格式', 'error');
    } finally {
      setTimeout(() => {
        setImporting(false);
        setImportProgress(0);
      }, 500);
    }
  };

  const handleAddPreset = async (preset: PresetList) => {
    setSelectedPreset(preset);
    setShowPresetModal(true);
  };

  const confirmAddPreset = async () => {
    if (!selectedPreset) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/preset/${selectedPreset.id}/add`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();
      if (data.success) {
        showToast(`已将"${selectedPreset.name}"添加到您的词汇表！`, 'success');
        setShowPresetModal(false);
        setSelectedPreset(null);
        fetchVocabularyLists();
      } else {
        showToast(data.message || '添加失败', 'error');
      }
    } catch (error) {
      console.error('添加预设词汇表失败:', error);
      showToast('添加预设词汇表失败', 'error');
    }
  };

  const handleDeleteList = async (listId: number) => {
    if (!confirm('确定要删除这个词汇表吗？')) return;

    setDeletingListId(listId);
    try {
      const response = await fetch(`${API_BASE_URL}/api/vocabulary/${listId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();
      if (data.success) {
        fetchVocabularyLists();
        showToast('词汇表已删除', 'success');
      } else {
        showToast(data.message || '删除失败', 'error');
      }
    } catch (error) {
      console.error('删除词汇表失败:', error);
      showToast('删除词汇表失败', 'error');
    } finally {
      setDeletingListId(null);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ielts': return '🎯';
      case 'cet': return '📚';
      case 'toefl': return '🌐';
      default: return '📖';
    }
  };

  if (loading) {
    return (
      <div className="vocabulary-list-page">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="vocabulary-list-page">
      <div className="page-header">
        <h1>📚 词汇表管理</h1>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + 新建词汇表
          </button>
          <button className="btn btn-secondary" onClick={() => setShowImportModal(true)}>
            📥 导入词汇
          </button>
        </div>
      </div>

      {/* 标签切换 */}
      <div className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'my' ? 'active' : ''}`}
          onClick={() => setActiveTab('my')}
        >
          我的词汇表
        </button>
        <button
          className={`tab-btn ${activeTab === 'preset' ? 'active' : ''}`}
          onClick={() => setActiveTab('preset')}
        >
          推荐词库
        </button>
      </div>

      {/* 我的词汇表 */}
      {activeTab === 'my' && (
        <div className="vocabulary-section">
          {userLists.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <h3>还没有词汇表</h3>
              <p>创建新词汇表或从推荐词库添加，开始你的学习之旅！</p>
              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                创建第一个词汇表
              </button>
            </div>
          ) : (
            <div className="vocabulary-grid">
              {userLists.map((list) => (
                <div key={list.id} className="vocabulary-card">
                  <div className="card-header">
                    <h3>{list.name}</h3>
                    {list.is_public ? <span className="badge public">公开</span> : <span className="badge private">私有</span>}
                  </div>
                  <p className="card-desc">{list.description || '暂无描述'}</p>
                  <div className="card-meta">
                    <span className="word-count">📖 {list.word_count} 词</span>
                    <span className="create-date">{new Date(list.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="card-actions">
                    <Link to={`/vocabulary/${list.id}`} className="btn btn-sm btn-primary">
                      查看详情
                    </Link>
                    <button className="btn btn-sm btn-outline" onClick={() => handleEditClick(list)}>
                      编辑
                    </button>
                    <button 
                      className="btn btn-sm btn-outline" 
                      onClick={() => handleDeleteList(list.id)}
                      disabled={deletingListId === list.id}
                    >
                      {deletingListId === list.id ? '删除中...' : '删除'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 推荐词库 */}
      {activeTab === 'preset' && (
        <div className="vocabulary-section">
          <div className="preset-intro">
            <p>精选权威词库，覆盖雅思、托福、大学英语等考试，让学习更有针对性。</p>
          </div>
          <div className="preset-grid">
            {presetLists.map((preset) => (
              <div key={preset.id} className="preset-card">
                <div className="preset-icon">{getCategoryIcon(preset.category)}</div>
                <div className="preset-info">
                  <h3>{preset.name}</h3>
                  <p>{preset.description}</p>
                  <span className="word-count">{preset.wordCount} 词</span>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => handleAddPreset(preset)}>
                  添加到我的词库
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 创建词汇表弹窗 */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>新建词汇表</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>词汇表名称 *</label>
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="例如：雅思核心词汇"
                  maxLength={50}
                />
              </div>
              <div className="form-group">
                <label>描述（可选）</label>
                <textarea
                  value={newListDesc}
                  onChange={(e) => setNewListDesc(e.target.value)}
                  placeholder="描述这个词汇表的用途..."
                  rows={3}
                  maxLength={200}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowCreateModal(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleCreateList} disabled={!newListName.trim()}>
                创建
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 导入词汇弹窗 */}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📥 导入词汇表</h2>
              <button className="close-btn" onClick={() => setShowImportModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="import-formats">
                <h4>支持的文件格式：</h4>
                <ul>
                  <li><strong>CSV</strong>：word,pos,meaning（表头可选）</li>
                  <li><strong>JSON</strong>：[{`{word, pos, meaning}`}, ...]</li>
                  <li><strong>TXT</strong>：单词|词性|释义（每行一组）</li>
                </ul>
              </div>
              <div className="form-group">
                <label>词汇表名称</label>
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="留空则自动生成"
                />
              </div>
              <div className="form-group">
                <label>选择文件 *</label>
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>
            {importing && (
              <div className="import-progress">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${Math.min(importProgress, 100)}%` }}
                  ></div>
                </div>
                <span className="progress-text">{Math.round(Math.min(importProgress, 100))}%</span>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowImportModal(false)} disabled={importing}>取消</button>
              <button
                className="btn btn-primary"
                onClick={handleImportVocabulary}
                disabled={!importFile || importing}
              >
                {importing ? '导入中...' : '开始导入'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 添加预设词汇表确认 */}
      {showPresetModal && selectedPreset && (
        <div className="modal-overlay" onClick={() => setShowPresetModal(false)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>添加词汇表</h2>
              <button className="close-btn" onClick={() => setShowPresetModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>确定要将「{selectedPreset.name}」（{selectedPreset.wordCount}词）添加到您的词库吗？</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowPresetModal(false)}>取消</button>
              <button className="btn btn-primary" onClick={confirmAddPreset}>确认添加</button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑词汇表弹窗 */}
      {showEditModal && editingList && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>编辑词汇表</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>词汇表名称 *</label>
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="例如：雅思核心词汇"
                  maxLength={50}
                />
              </div>
              <div className="form-group">
                <label>描述（可选）</label>
                <textarea
                  value={newListDesc}
                  onChange={(e) => setNewListDesc(e.target.value)}
                  placeholder="描述这个词汇表的用途..."
                  rows={3}
                  maxLength={200}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowEditModal(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleUpdateList} disabled={!newListName.trim()}>
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast 提示 */}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type}`}>
        {toast.message}
      </div>
    </div>
  );
};

export default VocabularyList;
