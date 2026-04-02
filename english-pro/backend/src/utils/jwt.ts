import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const GUEST_TOKEN_EXPIRES_IN = process.env.GUEST_TOKEN_EXPIRES_IN || '7d';

// JWT Payload 类型
export interface JWTPayload {
  userId: number;
  email: string;
  username: string;
  isGuest?: boolean;  // 游客标识
  guestTokenId?: string;  // 游客Token ID（用于识别同一游客）
}

// 游客Token元数据（存储在Redis中）
export interface GuestTokenMeta {
  guestId: string;
  createdAt: string;
  expiresAt: string;
}

// 生成普通用户JWT Token
export const generateToken = (payload: Omit<JWTPayload, 'isGuest'>): string => {
  const options: SignOptions = {
    expiresIn: JWT_EXPIRES_IN as SignOptions['expiresIn']
  };
  return jwt.sign(payload, JWT_SECRET, options);
};

// 生成游客JWT Token
export const generateGuestToken = (guestId: string): string => {
  const payload: JWTPayload = {
    userId: 0,
    email: '',
    username: '',
    isGuest: true,
    guestTokenId: guestId
  };
  const options: SignOptions = {
    expiresIn: GUEST_TOKEN_EXPIRES_IN as SignOptions['expiresIn']
  };
  return jwt.sign(payload, JWT_SECRET, options);
};

// 验证JWT Token
export const verifyToken = (token: string): JWTPayload => {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

// 解码JWT Token（不验证）
export const decodeToken = (token: string): JWTPayload | null => {
  try {
    return jwt.decode(token) as JWTPayload;
  } catch {
    return null;
  }
};
