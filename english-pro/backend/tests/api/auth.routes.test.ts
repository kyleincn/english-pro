import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const emailExists = vi.fn();
const create = vi.fn();
const findByEmail = vi.fn();
const updatePassword = vi.fn();
const verifyPassword = vi.fn();
const findById = vi.fn();
const cacheSet = vi.fn();
const cacheGet = vi.fn();
const cacheDel = vi.fn();
const generateToken = vi.fn(() => 'jwt-token');
const generateGuestToken = vi.fn(() => 'guest-token');
const verifyToken = vi.fn(() => ({ userId: 1, email: 'tester@example.com', username: 'tester' }));

vi.mock('../../src/models/User', () => ({
  emailExists,
  create,
  findByEmail,
  updatePassword,
  verifyPassword,
  findById
}));

vi.mock('../../src/utils/redis', () => ({
  cache: {
    set: cacheSet,
    get: cacheGet,
    del: cacheDel
  },
  reviewQueue: {
    addToQueue: vi.fn(),
    getDueWords: vi.fn(),
    getDueCount: vi.fn(),
    removeFromQueue: vi.fn(),
    getReviewPlan: vi.fn()
  },
  statsCache: {
    getUserStats: vi.fn(),
    setUserStats: vi.fn(),
    clearUserStats: vi.fn()
  },
  default: null
}));

vi.mock('../../src/utils/jwt', () => ({
  generateToken,
  generateGuestToken,
  verifyToken
}));

import authRoutes from '../../src/routes/auth';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('auth routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('注册缺少密码时应返回400', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ email: 'tester@example.com' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Email and password are required');
    expect(create).not.toHaveBeenCalled();
  });

  it('注册成功时应返回token与用户信息', async () => {
    emailExists.mockResolvedValue(false);
    create.mockResolvedValue({
      id: 1,
      email: 'tester@example.com',
      username: 'tester',
      total_words: 0,
      streak_days: 0
    });

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'tester@example.com',
        password: 'Abc12345',
        username: 'tester'
      });

    expect(response.status).toBe(201);
    expect(generateToken).toHaveBeenCalled();
    expect(response.body.token).toBe('jwt-token');
    expect(response.body.user.email).toBe('tester@example.com');
  });

  it('发送验证码时对不存在邮箱应返回通用成功文案且不写缓存', async () => {
    findByEmail.mockResolvedValue(null);

    const response = await request(app)
      .post('/api/auth/send-code')
      .send({ email: 'nobody@example.com' });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('If the email exists, a verification code has been sent');
    expect(cacheSet).not.toHaveBeenCalled();
  });

  it('验证码错误时应拒绝重置密码', async () => {
    findByEmail.mockResolvedValue({
      id: 1,
      email: 'tester@example.com'
    });
    cacheGet.mockResolvedValue('654321');

    const response = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: 'tester@example.com',
        code: '123456',
        newPassword: 'Abc12345'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid verification code');
    expect(updatePassword).not.toHaveBeenCalled();
    expect(cacheDel).not.toHaveBeenCalled();
  });
});
