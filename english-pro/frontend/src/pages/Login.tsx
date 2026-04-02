import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import './Login.css';

type ForgotStep = 'email' | 'code' | 'password';

export default function Login() {
  const navigate = useNavigate();
  const { login, register, isLoading, error, clearError, sendResetCode, resetPassword } = useAuthStore();
  
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // 找回密码状态
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<ForgotStep>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotErrors, setForgotErrors] = useState<Record<string, string>>({});
  const [countdown, setCountdown] = useState(0);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState('');

  const validateForm = () => {
    const errors: Record<string, string> = {};
    
    if (!formData.email) {
      errors.email = '请输入邮箱';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = '邮箱格式不正确';
    }
    
    if (!formData.password) {
      errors.password = '请输入密码';
    } else if (formData.password.length < 6) {
      errors.password = '密码至少6位';
    }
    
    if (!isLoginMode) {
      if (formData.password !== formData.confirmPassword) {
        errors.confirmPassword = '两次输入的密码不一致';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // 密码强度计算
  const calculatePasswordStrength = (password: string): { level: number; label: string } => {
    if (!password) return { level: 0, label: '' };
    
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    
    if (score <= 2) return { level: 1, label: '弱' };
    if (score <= 4) return { level: 2, label: '中' };
    return { level: 3, label: '强' };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    
    if (!validateForm()) return;
    
    try {
      if (isLoginMode) {
        await login(formData.email, formData.password);
      } else {
        // 简化注册：只传邮箱和密码，用户名使用邮箱前缀
        const username = formData.email.split('@')[0];
        await register(formData.email, formData.password, username);
      }
      navigate('/dashboard');
    } catch {
      // 错误已在store中处理
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // 清除对应字段的错误
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const switchMode = () => {
    setIsLoginMode(!isLoginMode);
    clearError();
    setFormErrors({});
    setFormData({
      email: '',
      password: '',
      confirmPassword: ''
    });
  };

  // 游客体验模式
  const handleGuestMode = () => {
    // 设置游客模式标记
    localStorage.setItem('guestMode', 'true');
    localStorage.setItem('guestUser', JSON.stringify({
      id: 'guest',
      email: 'guest@example.com',
      username: '游客用户',
      isGuest: true
    }));
    navigate('/dashboard');
  };

  // 倒计时效果
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // 找回密码相关函数
  const maskEmail = (email: string): string => {
    const atIndex = email.indexOf('@');
    if (atIndex <= 1) return email;
    const prefix = email.substring(0, 1);
    const masked = '*'.repeat(atIndex - 1);
    const domain = email.substring(atIndex);
    return prefix + masked + domain;
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const startCountdown = () => {
    setCountdown(60);
  };

  const validateForgotForm = () => {
    const errors: Record<string, string> = {};
    
    if (forgotStep === 'email') {
      if (!forgotEmail) {
        errors.forgotEmail = '请输入邮箱';
      } else if (!validateEmail(forgotEmail)) {
        errors.forgotEmail = '请输入有效的邮箱';
      }
    } else if (forgotStep === 'code') {
      if (!verificationCode) {
        errors.verificationCode = '请输入验证码';
      } else if (verificationCode.length !== 6) {
        errors.verificationCode = '验证码为6位数字';
      }
    } else if (forgotStep === 'password') {
      if (!newPassword) {
        errors.newPassword = '请输入新密码';
      } else if (newPassword.length < 6) {
        errors.newPassword = '密码至少6位';
      } else if (!/(?=.*[a-zA-Z])(?=.*[0-9])/.test(newPassword)) {
        errors.newPassword = '密码需包含字母和数字';
      } else if (newPassword !== confirmNewPassword) {
        errors.confirmNewPassword = '两次输入的密码不一致';
      }
    }
    
    setForgotErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSendCode = async () => {
    if (!validateForgotForm()) return;
    
    setForgotError('');
    
    // 调用API发送验证码
    const success = await sendResetCode(forgotEmail);
    
    if (success) {
      startCountdown();
      setForgotStep('code');
    }
  };

  const handleVerifyCode = async () => {
    if (!validateForgotForm()) return;
    
    setForgotError('');
    
    // 验证码验证逻辑移到resetPassword API中进行后端验证
    setForgotStep('password');
  };

  const handleResetPassword = async () => {
    if (!validateForgotForm()) return;
    
    setForgotError('');
    
    // 调用API重置密码
    const success = await resetPassword(forgotEmail, verificationCode, newPassword);
    
    if (success) {
      setForgotSuccess(true);
      setTimeout(() => {
        handleBackToLogin();
      }, 2000);
    }
  };

  const handleGoBack = () => {
    if (forgotStep === 'code') {
      setForgotStep('email');
      setVerificationCode('');
      setForgotErrors({});
    } else if (forgotStep === 'password') {
      setForgotStep('code');
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotErrors({});
    }
  };

  const handleBackToLogin = () => {
    setIsForgotMode(false);
    setForgotStep('email');
    setForgotEmail('');
    setVerificationCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setForgotErrors({});
    setForgotError('');
    setCountdown(0);
    setForgotSuccess(false);
  };

  return (
    <div className="login-page">
      <div className="auth-container">
        {/* 左侧品牌区 */}
        {!isForgotMode && (
          <div className="brand-section">
            <div className="brand-content">
              <div className="logo">📚</div>
              <h1>英进阶</h1>
              <p className="tagline">EnglishPro</p>
              <div className="features">
                <div className="feature-item">
                  <span className="feature-icon">🧠</span>
                  <span>科学记忆曲线</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">⏰</span>
                  <span>碎片化学习</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">🎯</span>
                  <span>词根词缀法</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 右侧表单区 */}
        <div className="form-section">
          <div className="form-container">
            {/* 找回密码成功提示 */}
            {forgotSuccess ? (
              <div className="forgot-success">
                <div className="success-icon">✓</div>
                <h2>密码重置成功</h2>
                <p>即将返回登录页面...</p>
              </div>
            ) : isForgotMode ? (
              /* 找回密码表单 */
              <>
                <div className="forgot-header">
                  <h2>找回密码</h2>
                  <button className="back-link" onClick={handleBackToLogin}>
                    返回登录
                  </button>
                </div>

                {/* 步骤指示器 */}
                <div className="forgot-steps">
                  <div className={`step-item ${forgotStep === 'email' ? 'active' : ''} ${['code', 'password'].includes(forgotStep) ? 'completed' : ''}`}>
                    <span className="step-num">1</span>
                    <span className="step-label">验证身份</span>
                  </div>
                  <div className="step-line"></div>
                  <div className={`step-item ${forgotStep === 'code' ? 'active' : ''} ${forgotStep === 'password' ? 'completed' : ''}`}>
                    <span className="step-num">2</span>
                    <span className="step-label">输入验证码</span>
                  </div>
                  <div className="step-line"></div>
                  <div className={`step-item ${forgotStep === 'password' ? 'active' : ''}`}>
                    <span className="step-num">3</span>
                    <span className="step-label">设置新密码</span>
                  </div>
                </div>

                {/* 步骤1：输入邮箱 */}
                {forgotStep === 'email' && (
                  <div className="forgot-form">
                    {forgotError && (
                      <div className="error-message">{forgotError}</div>
                    )}
                    <div className="form-group">
                      <label htmlFor="forgotEmail">邮箱</label>
                      <input
                        type="text"
                        id="forgotEmail"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="请输入注册时的邮箱"
                        className={forgotErrors.forgotEmail ? 'error' : ''}
                      />
                      {forgotErrors.forgotEmail && (
                        <span className="field-error">{forgotErrors.forgotEmail}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="submit-btn"
                      onClick={handleSendCode}
                      disabled={isLoading}
                    >
                      {isLoading ? '发送中...' : '发送验证码'}
                    </button>
                  </div>
                )}

                {/* 步骤2：输入验证码 */}
                {forgotStep === 'code' && (
                  <div className="forgot-form">
                    {forgotError && (
                      <div className="error-message">{forgotError}</div>
                    )}
                    <p className="code-hint">验证码已发送至：{maskEmail(forgotEmail)}，有效期5分钟</p>
                    <div className="form-group">
                      <label htmlFor="verificationCode">验证码</label>
                      <div className="code-input-group">
                        <input
                          type="text"
                          id="verificationCode"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="请输入6位验证码"
                          maxLength={6}
                          className={forgotErrors.verificationCode ? 'error' : ''}
                        />
                        <button
                          type="button"
                          className="resend-btn"
                          onClick={handleSendCode}
                          disabled={countdown > 0 || isLoading}
                        >
                          {countdown > 0 ? `${countdown}秒` : '重新获取'}
                        </button>
                      </div>
                      {forgotErrors.verificationCode && (
                        <span className="field-error">{forgotErrors.verificationCode}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="submit-btn"
                      onClick={handleVerifyCode}
                    >
                      验证
                    </button>
                    <button
                      type="button"
                      className="step-back-btn"
                      onClick={handleGoBack}
                    >
                      返回上一步
                    </button>
                  </div>
                )}

                {/* 步骤3：设置新密码 */}
                {forgotStep === 'password' && (
                  <div className="forgot-form">
                    {forgotError && (
                      <div className="error-message">{forgotError}</div>
                    )}
                    <div className="form-group">
                      <label htmlFor="newPassword">新密码</label>
                      <input
                        type="password"
                        id="newPassword"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="请输入新密码（至少6位，包含字母和数字）"
                        className={forgotErrors.newPassword ? 'error' : ''}
                      />
                      {/* 密码强度指示器 */}
                      {newPassword && (
                        <div className="password-strength">
                          <div className={`strength-bar weak ${calculatePasswordStrength(newPassword).level >= 1 ? 'active' : ''}`}></div>
                          <div className={`strength-bar medium ${calculatePasswordStrength(newPassword).level >= 2 ? 'active' : ''}`}></div>
                          <div className={`strength-bar strong ${calculatePasswordStrength(newPassword).level >= 3 ? 'active' : ''}`}></div>
                          <span className="strength-label">{calculatePasswordStrength(newPassword).label}</span>
                        </div>
                      )}
                      {forgotErrors.newPassword && (
                        <span className="field-error">{forgotErrors.newPassword}</span>
                      )}
                    </div>
                    <div className="form-group">
                      <label htmlFor="confirmNewPassword">确认新密码</label>
                      <input
                        type="password"
                        id="confirmNewPassword"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="请再次输入新密码"
                        className={forgotErrors.confirmNewPassword ? 'error' : ''}
                      />
                      {forgotErrors.confirmNewPassword && (
                        <span className="field-error">{forgotErrors.confirmNewPassword}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="submit-btn"
                      onClick={handleResetPassword}
                      disabled={isLoading}
                    >
                      {isLoading ? '重置中...' : '重置密码'}
                    </button>
                    <button
                      type="button"
                      className="step-back-btn"
                      onClick={handleGoBack}
                    >
                      返回上一步
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* 登录/注册表单 */
              <>
                <div className="tabs">
                  <button 
                    className={`tab-btn ${isLoginMode ? 'active' : ''}`}
                    onClick={() => !isLoginMode && switchMode()}
                  >
                    登录
                  </button>
                  <button 
                    className={`tab-btn ${!isLoginMode ? 'active' : ''}`}
                    onClick={() => isLoginMode && switchMode()}
                  >
                    注册
                  </button>
                </div>

                {error && (
                  <div className="error-message">{error}</div>
                )}

                <form onSubmit={handleSubmit} className="auth-form">
                  <div className="form-group">
                    <label htmlFor="email">邮箱</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="请输入邮箱"
                      className={formErrors.email ? 'error' : ''}
                    />
                    {formErrors.email && (
                      <span className="field-error">{formErrors.email}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="password">密码</label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="请输入密码（至少6位）"
                      className={formErrors.password ? 'error' : ''}
                    />
                    {formErrors.password && (
                      <span className="field-error">{formErrors.password}</span>
                    )}
                  </div>

                  {!isLoginMode && (
                    <div className="form-group">
                      <label htmlFor="confirmPassword">确认密码</label>
                      <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="请再次输入密码"
                        className={formErrors.confirmPassword ? 'error' : ''}
                      />
                      {formErrors.confirmPassword && (
                        <span className="field-error">{formErrors.confirmPassword}</span>
                      )}
                    </div>
                  )}

                  <button 
                    type="submit" 
                    className="submit-btn"
                    disabled={isLoading}
                  >
                    {isLoading ? '请稍候...' : (isLoginMode ? '登录' : '注册')}
                  </button>

                  {/* 游客体验模式 */}
                  <div className="guest-mode">
                    <span className="guest-divider">或</span>
                    <button 
                      type="button" 
                      className="guest-btn"
                      onClick={handleGuestMode}
                    >
                      👋 游客体验模式
                    </button>
                    <p className="guest-hint">无需注册，立即体验核心功能</p>
                  </div>

                  {isLoginMode && (
                    <div className="form-footer">
                      <button 
                        type="button" 
                        className="forgot-link"
                        onClick={() => setIsForgotMode(true)}
                      >
                        忘记密码？
                      </button>
                    </div>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
