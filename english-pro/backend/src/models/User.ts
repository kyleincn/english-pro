import { query, execute } from '../utils/db';
import bcrypt from 'bcryptjs';

// 用户类型定义
export interface User {
  id: number;
  email: string;
  password_hash: string;
  username: string;
  avatar_url?: string;
  total_words: number;
  streak_days: number;
  last_study_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserInput {
  email: string;
  password: string;
  username: string;
}

export interface UpdateUserInput {
  username?: string;
  avatar_url?: string;
}

// 根据ID查找用户
export const findById = async (id: number): Promise<User | null> => {
  const users = await query<User>('SELECT * FROM users WHERE id = ?', [id]);
  return users.length > 0 ? users[0] : null;
};

// 根据邮箱查找用户
export const findByEmail = async (email: string): Promise<User | null> => {
  const users = await query<User>('SELECT * FROM users WHERE email = ?', [email]);
  return users.length > 0 ? users[0] : null;
};

// 创建新用户
export const create = async (input: CreateUserInput): Promise<User> => {
  const { email, password, username } = input;
  
  // 密码加密
  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(password, saltRounds);
  
  const result = await execute(
    'INSERT INTO users (email, password_hash, username, total_words, streak_days) VALUES (?, ?, ?, 0, 0)',
    [email, passwordHash, username]
  );
  
  const user = await findById(result.insertId);
  if (!user) {
    throw new Error('Failed to create user');
  }
  
  return user;
};

// 验证密码
export const verifyPassword = async (password: string, passwordHash: string): Promise<boolean> => {
  return await bcrypt.compare(password, passwordHash);
};

// 更新用户信息
export const update = async (id: number, input: UpdateUserInput): Promise<User | null> => {
  const fields: string[] = [];
  const values: any[] = [];
  
  if (input.username !== undefined) {
    fields.push('username = ?');
    values.push(input.username);
  }
  
  if (input.avatar_url !== undefined) {
    fields.push('avatar_url = ?');
    values.push(input.avatar_url);
  }
  
  if (fields.length === 0) {
    return findById(id);
  }
  
  values.push(id);
  
  await execute(
    `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
    values
  );
  
  return findById(id);
};

// 更新学习统计
export const updateStats = async (id: number, stats: { total_words?: number; streak_days?: number; last_study_date?: Date }): Promise<void> => {
  const fields: string[] = [];
  const values: any[] = [];
  
  if (stats.total_words !== undefined) {
    fields.push('total_words = ?');
    values.push(stats.total_words);
  }
  
  if (stats.streak_days !== undefined) {
    fields.push('streak_days = ?');
    values.push(stats.streak_days);
  }
  
  if (stats.last_study_date !== undefined) {
    fields.push('last_study_date = ?');
    values.push(stats.last_study_date);
  }
  
  if (fields.length === 0) return;
  
  values.push(id);
  
  await execute(
    `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
    values
  );
};

// 更新密码
export const updatePassword = async (id: number, newPassword: string): Promise<void> => {
  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(newPassword, saltRounds);
  
  await execute(
    'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
    [passwordHash, id]
  );
};

// 检查邮箱是否已存在
export const emailExists = async (email: string): Promise<boolean> => {
  const users = await query('SELECT id FROM users WHERE email = ?', [email]);
  return users.length > 0;
};
