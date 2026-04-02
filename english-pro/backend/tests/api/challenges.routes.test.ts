import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const userMocks = vi.hoisted(() => ({
  findById: vi.fn()
}));

const challengeMocks = vi.hoisted(() => ({
  findByUserId: vi.fn(),
  findPendingForUser: vi.fn(),
  findActiveForUser: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  accept: vi.fn(),
  decline: vi.fn(),
  cancel: vi.fn(),
  updateProgress: vi.fn(),
  settle: vi.fn(),
  getStats: vi.fn(),
  getStreak: vi.fn()
}));

const activityMocks = vi.hoisted(() => ({
  createChallengeActivity: vi.fn()
}));

vi.mock('../../src/models/User', () => userMocks);
vi.mock('../../src/models/Friendship', () => ({}));
vi.mock('../../src/models/Challenge', () => challengeMocks);
vi.mock('../../src/models/ActivityFeed', () => activityMocks);
vi.mock('../../src/middleware/auth', () => ({
  authenticate: (req: any, res: any, next: any) => {
    req.user = { userId: 7, email: 'qa@example.com', username: 'qa' };
    next();
  }
}));

import challengeRoutes from '../../src/routes/challenges';

const app = express();
app.use(express.json());
app.use('/api/challenges', challengeRoutes);

describe('challenge routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('创建挑战缺少必填字段时应返回400', async () => {
    const response = await request(app)
      .post('/api/challenges')
      .send({ challengedId: 9, challengeType: 'friend' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Missing required fields');
    expect(challengeMocks.create).not.toHaveBeenCalled();
  });

  it('创建挑战时非法周期类型应返回400', async () => {
    userMocks.findById.mockResolvedValue({ id: 9, username: 'target' });

    const response = await request(app)
      .post('/api/challenges')
      .send({
        challengedId: 9,
        challengeType: 'friend',
        periodType: 'monthly',
        goal: 20,
        scoreRule: 'words_count'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid period type. Must be daily or weekly');
    expect(challengeMocks.create).not.toHaveBeenCalled();
  });

  it('非被挑战者接受挑战时应返回403', async () => {
    challengeMocks.findById.mockResolvedValue({
      id: 3,
      challenger_id: 1,
      challenged_id: 9,
      status: 'pending'
    });

    const response = await request(app).post('/api/challenges/3/accept');

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('You are not the challenged user');
    expect(challengeMocks.accept).not.toHaveBeenCalled();
  });

  it('非active挑战上报进度时应返回400', async () => {
    challengeMocks.findById.mockResolvedValue({
      id: 5,
      challenger_id: 7,
      challenged_id: 9,
      status: 'pending'
    });

    const response = await request(app)
      .post('/api/challenges/5/progress')
      .send({ progress: 3 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Challenge is not active');
    expect(challengeMocks.updateProgress).not.toHaveBeenCalled();
  });

  it('结算进行中挑战时应返回结果并生成胜负动态', async () => {
    challengeMocks.findById
      .mockResolvedValueOnce({
        id: 8,
        challenger_id: 7,
        challenged_id: 9,
        status: 'active'
      })
      .mockResolvedValueOnce({
        id: 8,
        challenger_id: 7,
        challenged_id: 9,
        status: 'completed',
        winner_id: 7,
        loser_id: 9
      });
    challengeMocks.settle.mockResolvedValue({
      winnerId: 7,
      loserId: 9,
      rewardXp: 120
    });

    const response = await request(app).post('/api/challenges/8/settle');

    expect(response.status).toBe(200);
    expect(challengeMocks.settle).toHaveBeenCalledWith(8);
    expect(activityMocks.createChallengeActivity).toHaveBeenNthCalledWith(1, 7, 8, true, 120);
    expect(activityMocks.createChallengeActivity).toHaveBeenNthCalledWith(2, 9, 8, false, 0);
    expect(response.body.result.winnerId).toBe(7);
    expect(response.body.result.challenge.status).toBe('completed');
  });
});
