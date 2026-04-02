import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

// API基础配置
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// 创建axios实例
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器 - 添加token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理错误
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token过期或无效，清除本地存储并跳转登录
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 通用请求方法
export const request = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const response = await api(config);
  return response.data;
};

// GET请求
export const get = async <T>(url: string, params?: any): Promise<T> => {
  return request<T>({ method: 'GET', url, params });
};

// POST请求
export const post = async <T>(url: string, data?: any): Promise<T> => {
  return request<T>({ method: 'POST', url, data });
};

// PUT请求
export const put = async <T>(url: string, data?: any): Promise<T> => {
  return request<T>({ method: 'PUT', url, data });
};

// DELETE请求
export const del = async <T>(url: string): Promise<T> => {
  return request<T>({ method: 'DELETE', url });
};

export default api;
