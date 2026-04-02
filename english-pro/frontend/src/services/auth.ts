import { post, get } from '../utils/api';
import type { AuthResponse, User } from '../types';

// 用户注册
export const register = async (data: {
  email: string;
  password: string;
  username: string;
}): Promise<AuthResponse> => {
  return post<AuthResponse>('/auth/register', data);
};

// 用户登录
export const login = async (data: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  return post<AuthResponse>('/auth/login', data);
};

// 获取当前用户信息
export const getMe = async (): Promise<User> => {
  return get<User>('/auth/me');
};

// 修改密码
export const changePassword = async (data: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> => {
  return post<{ message: string }>('/auth/change-password', data);
};

// 保存用户到本地存储
export const saveUserToStorage = (user: User, token: string): void => {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', token);
};

// 从本地存储获取用户
export const getUserFromStorage = (): User | null => {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
  return null;
};

// 清除本地存储
export const clearStorage = (): void => {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
};

// 检查是否已登录
export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem('token');
};

// 发送验证码（找回密码）
export const sendVerificationCode = async (email: string): Promise<{ message: string }> => {
  return post<{ message: string }>('/auth/send-code', { email });
};

// 重置密码（通过验证码）
export const resetPassword = async (data: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ message: string }> => {
  return post<{ message: string }>('/auth/reset-password', data);
};
