import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const privacyMocks = vi.hoisted(() => ({
  findByUserId: vi.fn(),
  upsert: vi.fn(),
  resetToDefault: vi.fn(),
  canReceiveFriendRequests: vi.fn(),
  canReceiveGroupInvites: vi.fn(),
  canViewProfile: vi.fn(),
  canViewActivity: vi.fn()
}));

const activityMocks = vi.hoisted(() => ({
  findForUser: vi.fn(),
  findFriendsActivities: vi.fn(),
  findGroupActivities: vi.fn(),
  findByUserId: vi.fn(),
  remove: vi.fn(),
  countByUserId: vi.fn(),
  createStudyActivity: vi.fn(),
  createChallengeActivity: vi.fn(),
  createCheckinActivity: vi.fn(),
  createAchievementActivity: vi.fn()
}));

vi.mock('../../src/models/UserPrivacySettings', () => privacyMocks);
vi.mock('../../src/models/ActivityFeed', () => activityMocks);
vi.mock('../../src/middleware/auth', () => ({
  authenticate: (req: any, res: any, next: any) => {
    req.user = { userId: 7, email: 'qa@example.com', username: 'qa' };
    next();
  },
  optionalAuth: (req: any, res: any, next: any) => {
    if (req.headers.authorization) {
      req.user = { userId: 7, email: 'qa@example.com', username: 'qa' };
    }
    next();
  }
}));

import privacyRoutes from '../../src/routes/privacy';
import activityFeedRoutes from '../../src/routes/activityFeed';

const app = express();
app.use(express.json());
app.use('/api/privacy', privacyRoutes);
app.use('/api/activity-feed', activityFeedRoutes);

describe('privacy and activity feed routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('首次获取隐私设置时应自动创建默认值', async () => {
    privacyMocks.findByUserId.mockResolvedValue(null);
    privacyMocks.upsert.mockResolvedValue({
      user_id: 7,
      profile_visibility: 'friends',
      activity_visibility: 'friends',
      learning_stats_visibility: 'friends',
      allow_friend_requests: true,
      allow_group_invites: true
    });

    const response = await request(app).get('/api/privacy');

    expect(response.status).toBe(200);
    expect(privacyMocks.upsert).toHaveBeenCalledWith(7, {});
    expect(response.body.activity_visibility).toBe('friends');
  });

  it('更新隐私设置时非法动态可见性应返回400', async () => {
    const response = await request(app)
      .put('/api/privacy')
      .send({ activityVisibility: 'team' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid activity visibility');
    expect(privacyMocks.upsert).not.toHaveBeenCalled();
  });

  it('重置隐私设置时应调用默认值恢复', async () => {
    const response = await request(app).post('/api/privacy/reset');

    expect(response.status).toBe(200);
    expect(privacyMocks.resetToDefault).toHaveBeenCalledWith(7);
    expect(response.body.message).toBe('Privacy settings reset to default');
  });

  it('未登录访问小组动态时也应正常返回公开结果', async () => {
    activityMocks.findGroupActivities.mockResolvedValue([{ id: 1, activity_type: 'checkin' }]);

    const response = await request(app).get('/api/activity-feed/group/9');

    expect(response.status).toBe(200);
    expect(activityMocks.findGroupActivities).toHaveBeenCalledWith(9, 20);
    expect(response.body.total).toBe(1);
  });

  it('获取小组动态时非法 groupId 应返回400', async () => {
    const response = await request(app).get('/api/activity-feed/group/not-a-number');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid group ID');
    expect(activityMocks.findGroupActivities).toHaveBeenCalledTimes(0);
  });

  it('删除动态时非法 activityId 应返回400', async () => {
    const response = await request(app).delete('/api/activity-feed/invalid-id');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid activity ID');
    expect(activityMocks.remove).not.toHaveBeenCalled();
  });

  it('获取动态统计时应返回总动态数', async () => {
    activityMocks.countByUserId.mockResolvedValue(6);

    const response = await request(app).get('/api/activity-feed/stats');

    expect(response.status).toBe(200);
    expect(response.body.totalActivities).toBe(6);
  });
});
