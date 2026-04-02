import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.fn();

vi.mock('../../src/utils/db', () => ({
  query,
  testConnection: vi.fn(),
  execute: vi.fn(),
  getConnection: vi.fn(),
  transaction: vi.fn(),
  default: {}
}));

vi.mock('../../src/middleware/auth', () => ({
  authenticate: (req: any, res: any, next: any) => {
    req.user = { userId: 7, email: 'qa@example.com', username: 'qa' };
    next();
  }
}));

import leaderboardRoutes from '../../src/routes/leaderboard';

const app = express();
app.use(express.json());
app.use('/api/leaderboard', leaderboardRoutes);

describe('leaderboard routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('非法排序类型应回退到白名单字段 total_xp', async () => {
    query
      .mockResolvedValueOnce([
        {
          user_id: 1,
          username: 'Alice',
          avatar_url: null,
          total_words: 10,
          streak_days: 4,
          total_xp: 50
        }
      ])
      .mockResolvedValueOnce([{ count: 1 }]);

    const response = await request(app).get('/api/leaderboard?type=hack&page=1&limit=10');

    expect(response.status).toBe(200);
    expect(response.body.entries).toHaveLength(1);
    expect(query.mock.calls[0][0]).toContain('ORDER BY total_xp DESC');
    expect(query.mock.calls[0][0]).not.toContain('hack');
  });

  it('我的排名接口应根据指定类型返回排名与统计', async () => {
    query
      .mockResolvedValueOnce([
        {
          total_words: 25,
          streak_days: 8,
          total_xp: 40
        }
      ])
      .mockResolvedValueOnce([{ rank: 3 }]);

    const response = await request(app).get('/api/leaderboard/me?type=words');

    expect(response.status).toBe(200);
    expect(response.body.rank).toBe(3);
    expect(response.body.stats.total_words).toBe(25);
    expect(query.mock.calls[1][0]).toContain('WHERE total_words > ?');
  });
});
