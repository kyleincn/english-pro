import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const userMocks = vi.hoisted(() => ({
  findById: vi.fn()
}));

const friendshipMocks = vi.hoisted(() => ({
  findAcceptedFriends: vi.fn(),
  findPendingReceived: vi.fn(),
  findPendingSent: vi.fn(),
  searchUsers: vi.fn(),
  sendFriendRequest: vi.fn(),
  acceptFriendRequest: vi.fn(),
  rejectFriendRequest: vi.fn(),
  blockUser: vi.fn(),
  unblockUser: vi.fn(),
  removeFriend: vi.fn(),
  countFriends: vi.fn(),
  countPendingReceived: vi.fn(),
  createInviteCode: vi.fn(),
  findInviteByCode: vi.fn(),
  useInviteCode: vi.fn(),
  getMyInviteCodes: vi.fn(),
  isBlockedBy: vi.fn(),
  findFriendship: vi.fn()
}));

vi.mock('../../src/models/User', () => userMocks);
vi.mock('../../src/models/Friendship', () => friendshipMocks);
vi.mock('../../src/middleware/auth', () => ({
  authenticate: (req: any, res: any, next: any) => {
    req.user = { userId: 7, email: 'qa@example.com', username: 'qa' };
    next();
  }
}));

import friendsRoutes from '../../src/routes/friends';

const app = express();
app.use(express.json());
app.use('/api/friends', friendsRoutes);

describe('friends routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('向自己发送好友申请应返回400', async () => {
    const response = await request(app)
      .post('/api/friends/request')
      .send({ friendId: 7 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Cannot add yourself as friend');
    expect(userMocks.findById).not.toHaveBeenCalled();
    expect(friendshipMocks.sendFriendRequest).not.toHaveBeenCalled();
  });

  it('被对方拉黑时应禁止发送好友申请', async () => {
    userMocks.findById.mockResolvedValue({ id: 9, username: 'blocked-user' });
    friendshipMocks.isBlockedBy.mockResolvedValue(true);

    const response = await request(app)
      .post('/api/friends/request')
      .send({ friendId: 9 });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Cannot send friend request to this user');
    expect(friendshipMocks.sendFriendRequest).not.toHaveBeenCalled();
  });

  it('发送好友申请成功时应返回pending关系', async () => {
    userMocks.findById.mockResolvedValue({ id: 9, username: 'friend' });
    friendshipMocks.isBlockedBy.mockResolvedValue(false);
    friendshipMocks.findFriendship.mockResolvedValue(null);
    friendshipMocks.sendFriendRequest.mockResolvedValue({ id: 18, status: 'pending' });

    const response = await request(app)
      .post('/api/friends/request')
      .send({ friendId: 9 });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Friend request sent successfully');
    expect(response.body.friendship).toEqual({
      id: 18,
      friendId: 9,
      status: 'pending'
    });
  });

  it('创建好友邀请码时应返回邀请码和过期时间', async () => {
    friendshipMocks.createInviteCode.mockResolvedValue({
      invite_code: 'INV-ABCD1234',
      expires_at: '2026-04-04T00:00:00Z'
    });

    const response = await request(app)
      .post('/api/friends/invite-code')
      .send({ expiresInHours: 48 });

    expect(response.status).toBe(201);
    expect(friendshipMocks.createInviteCode).toHaveBeenCalledWith(7, 48);
    expect(response.body.inviteCode).toBe('INV-ABCD1234');
    expect(response.body.expiresAt).toBe('2026-04-04T00:00:00Z');
  });

  it('使用过期邀请码时应返回400且不发送好友申请', async () => {
    friendshipMocks.findInviteByCode.mockResolvedValue({
      id: 12,
      inviter_id: 9,
      invite_code: 'INV-EXPIRED',
      expires_at: '2026-04-01T00:00:00Z',
      used: false
    });

    const response = await request(app)
      .post('/api/friends/use-invite-code')
      .send({ inviteCode: 'INV-EXPIRED' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invite code has expired');
    expect(friendshipMocks.sendFriendRequest).not.toHaveBeenCalled();
    expect(friendshipMocks.useInviteCode).not.toHaveBeenCalled();
  });

  it('删除非已接受好友关系时应返回404', async () => {
    friendshipMocks.findFriendship.mockResolvedValue({ id: 3, status: 'pending' });

    const response = await request(app).delete('/api/friends/9');

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Friendship not found');
    expect(friendshipMocks.removeFriend).not.toHaveBeenCalled();
  });
});
