import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../../src/stores/authStore';
import * as authService from '../../src/services/auth';

vi.mock('../../src/services/auth', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
  saveUserToStorage: vi.fn(),
  getUserFromStorage: vi.fn(() => null),
  clearStorage: vi.fn(),
  isAuthenticated: vi.fn(() => false),
  sendVerificationCode: vi.fn(),
  resetPassword: vi.fn()
}));

const mockUser = {
  id: 1,
  email: 'tester@example.com',
  username: 'tester',
  total_words: 20,
  streak_days: 5,
  created_at: '2026-04-02T00:00:00.000Z'
};

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      codeSent: false
    });
  });

  it('登录成功后应写入用户状态并标记为已认证', async () => {
    vi.mocked(authService.login).mockResolvedValue({
      message: 'ok',
      token: 'jwt-token',
      user: mockUser
    });

    await useAuthStore.getState().login('tester@example.com', 'abc123');

    expect(authService.login).toHaveBeenCalledWith({
      email: 'tester@example.com',
      password: 'abc123'
    });
    expect(authService.saveUserToStorage).toHaveBeenCalledWith(mockUser, 'jwt-token');
    expect(useAuthStore.getState().user).toEqual(mockUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().isLoading).toBe(false);
  });

  it('发送重置验证码失败时应保留错误信息且不进入已发送状态', async () => {
    vi.mocked(authService.sendVerificationCode).mockRejectedValue({
      response: {
        data: {
          message: '发送验证码失败'
        }
      }
    });

    const success = await useAuthStore.getState().sendResetCode('tester@example.com');

    expect(success).toBe(false);
    expect(useAuthStore.getState().codeSent).toBe(false);
    expect(useAuthStore.getState().error).toBe('发送验证码失败');
    expect(useAuthStore.getState().isLoading).toBe(false);
  });

  it('获取当前用户失败时应清空登录态', async () => {
    vi.mocked(authService.isAuthenticated).mockReturnValue(true);
    vi.mocked(authService.getMe).mockRejectedValue(new Error('expired'));
    useAuthStore.setState({
      user: mockUser,
      isAuthenticated: true,
      isLoading: false,
      error: null,
      codeSent: false
    });

    await useAuthStore.getState().fetchUser();

    expect(authService.clearStorage).toHaveBeenCalled();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().isLoading).toBe(false);
  });
});
