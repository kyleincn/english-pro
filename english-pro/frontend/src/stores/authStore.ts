import { create } from 'zustand';
import type { User } from '../types';
import * as authService from '../services/auth';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  codeSent: boolean;
  isGuest: boolean;
  
  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<void>;
  logout: () => void;
  fetchUser: () => Promise<void>;
  clearError: () => void;
  sendResetCode: (email: string) => Promise<boolean>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<boolean>;
  initGuestMode: () => void;
}

const getGuestUser = (): User | null => {
  if (localStorage.getItem('guestMode') === 'true') {
    const guestUserStr = localStorage.getItem('guestUser');
    if (guestUserStr) {
      try {
        return JSON.parse(guestUserStr);
      } catch {
        return null;
      }
    }
  }
  return null;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: authService.getUserFromStorage() || getGuestUser(),
  isAuthenticated: authService.isAuthenticated() || localStorage.getItem('guestMode') === 'true',
  isLoading: false,
  error: null,
  codeSent: false,
  isGuest: localStorage.getItem('guestMode') === 'true',

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login({ email, password });
      authService.saveUserToStorage(response.user, response.token);
      set({ 
        user: response.user, 
        isAuthenticated: true, 
        isLoading: false 
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '登录失败，请重试', 
        isLoading: false 
      });
      throw error;
    }
  },

  register: async (email: string, password: string, username: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register({ email, password, username });
      authService.saveUserToStorage(response.user, response.token);
      set({ 
        user: response.user, 
        isAuthenticated: true, 
        isLoading: false 
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '注册失败，请重试', 
        isLoading: false 
      });
      throw error;
    }
  },

  logout: () => {
    authService.clearStorage();
    // 清除游客模式
    localStorage.removeItem('guestMode');
    localStorage.removeItem('guestUser');
    set({ 
      user: null, 
      isAuthenticated: false, 
      error: null,
      codeSent: false,
      isGuest: false
    });
  },

  initGuestMode: () => {
    const guestUser = getGuestUser();
    if (guestUser) {
      set({
        user: guestUser,
        isAuthenticated: true,
        isGuest: true
      });
    }
  },

  fetchUser: async () => {
    if (!authService.isAuthenticated()) return;
    
    set({ isLoading: true });
    try {
      const user = await authService.getMe();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      authService.clearStorage();
      set({ 
        user: null, 
        isAuthenticated: false, 
        isLoading: false 
      });
    }
  },

  clearError: () => set({ error: null }),

  sendResetCode: async (email: string) => {
    set({ isLoading: true, error: null, codeSent: false });
    try {
      await authService.sendVerificationCode(email);
      set({ isLoading: false, codeSent: true });
      return true;
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '发送验证码失败，请重试', 
        isLoading: false,
        codeSent: false
      });
      return false;
    }
  },

  resetPassword: async (email: string, code: string, newPassword: string) => {
    set({ isLoading: true, error: null });
    try {
      await authService.resetPassword({ email, code, newPassword });
      set({ isLoading: false });
      return true;
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || '重置密码失败，请重试', 
        isLoading: false
      });
      return false;
    }
  }
}));
