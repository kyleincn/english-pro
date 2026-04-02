import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const groupMocks = vi.hoisted(() => ({
  findByUserId: vi.fn(),
  calculateGoalStatus: vi.fn(),
  findPublic: vi.fn(),
  findById: vi.fn(),
  getMemberRole: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  deleteGroup: vi.fn(),
  findByInviteCode: vi.fn(),
  isMember: vi.fn(),
  join: vi.fn(),
  leave: vi.fn(),
  getMembers: vi.fn(),
  setAdmin: vi.fn(),
  removeAdmin: vi.fn(),
  removeMember: vi.fn(),
  getMemberStats: vi.fn(),
  checkIn: vi.fn(),
  updateContribution: vi.fn(),
  updateRemindOptIn: vi.fn()
}));

const activityMocks = vi.hoisted(() => ({
  createCheckinActivity: vi.fn()
}));

vi.mock('../../src/models/StudyGroup', () => groupMocks);
vi.mock('../../src/models/ActivityFeed', () => activityMocks);
vi.mock('../../src/middleware/auth', () => ({
  authenticate: (req: any, res: any, next: any) => {
    req.user = { userId: 7, email: 'qa@example.com', username: 'qa' };
    next();
  }
}));

import groupRoutes from '../../src/routes/groups';

const app = express();
app.use(express.json());
app.use('/api/groups', groupRoutes);

describe('group routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('创建小组时非法可见性应返回400', async () => {
    const response = await request(app)
      .post('/api/groups')
      .send({ name: 'Social Group', visibility: 'protected' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid visibility');
    expect(groupMocks.create).not.toHaveBeenCalled();
  });

  it('私密小组不允许直接加入', async () => {
    groupMocks.findById.mockResolvedValue({
      id: 12,
      name: 'Private Group',
      visibility: 'private',
      member_count: 1,
      max_members: 30
    });

    const response = await request(app).post('/api/groups/12/join');

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('This group is private. Please use invite code');
    expect(groupMocks.join).not.toHaveBeenCalled();
  });

  it('邀请码加入满员小组时应返回400', async () => {
    groupMocks.findByInviteCode.mockResolvedValue({
      id: 15,
      name: 'Full Group',
      member_count: 50,
      max_members: 50
    });
    groupMocks.isMember.mockResolvedValue(false);

    const response = await request(app)
      .post('/api/groups/join')
      .send({ inviteCode: 'ENGP-FULL-0001' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Group is full');
    expect(groupMocks.join).not.toHaveBeenCalled();
  });

  it('owner 退出小组时应被拦截', async () => {
    groupMocks.getMemberRole.mockResolvedValue('owner');

    const response = await request(app).post('/api/groups/8/leave');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Owner cannot leave the group. Please delete the group instead');
    expect(groupMocks.leave).not.toHaveBeenCalled();
  });

  it('组员打卡成功时应返回连续天数并生成动态', async () => {
    groupMocks.isMember.mockResolvedValue(true);
    groupMocks.getMemberStats
      .mockResolvedValueOnce({ streak_days: 2 })
      .mockResolvedValueOnce({ streak_days: 3 });

    const response = await request(app).post('/api/groups/9/checkin');

    expect(response.status).toBe(200);
    expect(groupMocks.checkIn).toHaveBeenCalledWith(9, 7);
    expect(activityMocks.createCheckinActivity).toHaveBeenCalledWith(7, 9, 3);
    expect(response.body.streakDays).toBe(3);
  });

  it('更新提醒设置时 optIn 非布尔值应返回400', async () => {
    const response = await request(app)
      .post('/api/groups/9/remind')
      .send({ optIn: 'yes' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('optIn must be a boolean');
    expect(groupMocks.updateRemindOptIn).not.toHaveBeenCalled();
  });

  it('设置管理员时应优先使用路径参数中的 groupId', async () => {
    const response = await request(app)
      .post('/api/groups/9/set-admin')
      .send({ userId: 11 });

    expect(response.status).toBe(200);
    expect(groupMocks.setAdmin).toHaveBeenCalledWith(9, 11, 7);
    expect(response.body.message).toBe('Admin set successfully');
  });

  it('移除自己时应提示走 leave 流程', async () => {
    const response = await request(app)
      .post('/api/groups/9/remove-member')
      .send({ groupId: 9, userId: 7 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Cannot remove yourself. Use leave instead');
    expect(groupMocks.removeMember).not.toHaveBeenCalled();
  });
});
