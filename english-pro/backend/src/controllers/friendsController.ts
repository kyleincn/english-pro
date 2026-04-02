import { Request, Response } from 'express';
import * as FriendshipModel from '../models/Friendship';
import * as UserModel from '../models/User';

// =============================================
// 获取好友列表
// =============================================
export const getFriends = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const friends = await FriendshipModel.findAcceptedFriends(userId);

    res.json({
      friends,
      total: friends.length
    });
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取待处理的好友申请
// =============================================
export const getPendingRequests = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const [received, sent] = await Promise.all([
      FriendshipModel.findPendingReceived(userId),
      FriendshipModel.findPendingSent(userId)
    ]);

    res.json({
      received,
      sent,
      totalReceived: received.length,
      totalSent: sent.length
    });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 搜索用户（用于添加好友）
// =============================================
export const searchUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { q, limit = '20' } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({ message: 'Search keyword is required' });
      return;
    }

    const users = await FriendshipModel.searchUsers(userId, q, parseInt(limit as string));

    res.json({
      users,
      total: users.length
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 发送好友申请
// =============================================
export const sendFriendRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { friendId } = req.body;

    if (!friendId) {
      res.status(400).json({ message: 'Friend ID is required' });
      return;
    }

    const friendIdNum = parseInt(friendId);
    if (isNaN(friendIdNum)) {
      res.status(400).json({ message: 'Invalid friend ID' });
      return;
    }

    // 不能添加自己
    if (userId === friendIdNum) {
      res.status(400).json({ message: 'Cannot add yourself as friend' });
      return;
    }

    // 检查目标用户是否存在
    const friend = await UserModel.findById(friendIdNum);
    if (!friend) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // 检查是否已被对方拉黑
    const isBlocked = await FriendshipModel.isBlockedBy(userId, friendIdNum);
    if (isBlocked) {
      res.status(403).json({ message: 'Cannot send friend request to this user' });
      return;
    }

    // 检查是否已存在关系
    const existing = await FriendshipModel.findFriendship(userId, friendIdNum);
    if (existing) {
      if (existing.status === 'accepted') {
        res.status(409).json({ message: 'Already friends' });
      } else if (existing.status === 'pending') {
        res.status(409).json({ message: 'Friend request already sent' });
      } else {
        res.status(409).json({ message: 'User is blocked' });
      }
      return;
    }

    // 创建好友申请
    const friendship = await FriendshipModel.sendFriendRequest(userId, friendIdNum);

    res.status(201).json({
      message: 'Friend request sent successfully',
      friendship: {
        id: friendship.id,
        friendId: friendIdNum,
        status: friendship.status
      }
    });
  } catch (error) {
    console.error('Send friend request error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 接受好友申请
// =============================================
export const acceptFriendRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { friendshipId } = req.params;

    if (!friendshipId) {
      res.status(400).json({ message: 'Friendship ID is required' });
      return;
    }

    const friendshipIdNum = parseInt(friendshipId);
    if (isNaN(friendshipIdNum)) {
      res.status(400).json({ message: 'Invalid friendship ID' });
      return;
    }

    // 检查申请是否存在且属于当前用户
    const existing = await FriendshipModel.findFriendship(
      await getFriendIdFromFriendship(friendshipIdNum),
      userId
    );

    if (!existing || existing.status !== 'pending') {
      res.status(404).json({ message: 'Friend request not found or already processed' });
      return;
    }

    await FriendshipModel.acceptFriendRequest(friendshipIdNum, userId);

    res.json({
      message: 'Friend request accepted'
    });
  } catch (error) {
    console.error('Accept friend request error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 拒绝好友申请
// =============================================
export const rejectFriendRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { friendshipId } = req.params;

    if (!friendshipId) {
      res.status(400).json({ message: 'Friendship ID is required' });
      return;
    }

    const friendshipIdNum = parseInt(friendshipId);
    if (isNaN(friendshipIdNum)) {
      res.status(400).json({ message: 'Invalid friendship ID' });
      return;
    }

    await FriendshipModel.rejectFriendRequest(friendshipIdNum, userId);

    res.json({
      message: 'Friend request rejected'
    });
  } catch (error) {
    console.error('Reject friend request error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 拉黑用户
// =============================================
export const blockUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { userId: blockedUserId } = req.body;

    if (!blockedUserId) {
      res.status(400).json({ message: 'User ID is required' });
      return;
    }

    const blockedUserIdNum = parseInt(blockedUserId);
    if (isNaN(blockedUserIdNum)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    // 不能拉黑自己
    if (userId === blockedUserIdNum) {
      res.status(400).json({ message: 'Cannot block yourself' });
      return;
    }

    await FriendshipModel.blockUser(userId, blockedUserIdNum);

    res.json({
      message: 'User blocked successfully'
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 解除拉黑
// =============================================
export const unblockUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { userId: blockedUserId } = req.body;

    if (!blockedUserId) {
      res.status(400).json({ message: 'User ID is required' });
      return;
    }

    const blockedUserIdNum = parseInt(blockedUserId);
    if (isNaN(blockedUserIdNum)) {
      res.status(400).json({ message: 'Invalid user ID' });
      return;
    }

    await FriendshipModel.unblockUser(userId, blockedUserIdNum);

    res.json({
      message: 'User unblocked successfully'
    });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 删除好友
// =============================================
export const removeFriend = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { friendId } = req.params;

    if (!friendId) {
      res.status(400).json({ message: 'Friend ID is required' });
      return;
    }

    const friendIdNum = parseInt(friendId);
    if (isNaN(friendIdNum)) {
      res.status(400).json({ message: 'Invalid friend ID' });
      return;
    }

    // 检查是否确实是好友关系
    const existing = await FriendshipModel.findFriendship(userId, friendIdNum);
    if (!existing || existing.status !== 'accepted') {
      res.status(404).json({ message: 'Friendship not found' });
      return;
    }

    await FriendshipModel.removeFriend(userId, friendIdNum);

    res.json({
      message: 'Friend removed successfully'
    });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取好友统计
// =============================================
export const getStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const [friendCount, pendingCount] = await Promise.all([
      FriendshipModel.countFriends(userId),
      FriendshipModel.countPendingReceived(userId)
    ]);

    res.json({
      friendCount,
      pendingCount
    });
  } catch (error) {
    console.error('Get friend stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 创建好友邀请码
// =============================================
export const createInviteCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { expiresInHours = '24' } = req.body;

    const invite = await FriendshipModel.createInviteCode(userId, parseInt(expiresInHours));

    res.status(201).json({
      inviteCode: invite.invite_code,
      expiresAt: invite.expires_at
    });
  } catch (error) {
    console.error('Create invite code error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 使用邀请码添加好友
// =============================================
export const useInviteCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { inviteCode } = req.body;

    if (!inviteCode) {
      res.status(400).json({ message: 'Invite code is required' });
      return;
    }

    // 查找邀请码
    const invite = await FriendshipModel.findInviteByCode(inviteCode);
    if (!invite) {
      res.status(404).json({ message: 'Invalid invite code' });
      return;
    }

    // 检查是否已过期
    if (new Date(invite.expires_at) < new Date()) {
      res.status(400).json({ message: 'Invite code has expired' });
      return;
    }

    // 检查是否已使用
    if (invite.used) {
      res.status(400).json({ message: 'Invite code has already been used' });
      return;
    }

    // 不能添加自己
    if (invite.inviter_id === userId) {
      res.status(400).json({ message: 'Cannot use your own invite code' });
      return;
    }

    // 检查是否已经是好友
    const existing = await FriendshipModel.findFriendship(userId, invite.inviter_id);
    if (existing && existing.status === 'accepted') {
      res.status(409).json({ message: 'Already friends' });
      return;
    }

    // 使用邀请码发送好友申请
    const friendship = await FriendshipModel.sendFriendRequest(userId, invite.inviter_id);

    // 标记邀请码已使用
    await FriendshipModel.useInviteCode(invite.id, userId);

    res.status(201).json({
      message: 'Friend request sent successfully',
      friendship: {
        id: friendship.id,
        inviterId: invite.inviter_id,
        status: friendship.status
      }
    });
  } catch (error) {
    console.error('Use invite code error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取我的邀请码列表
// =============================================
export const getMyInviteCodes = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const invites = await FriendshipModel.getMyInviteCodes(userId);

    res.json({
      invites,
      total: invites.length
    });
  } catch (error) {
    console.error('Get invite codes error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 辅助函数：从 friendship ID 获取 friend ID
// =============================================
async function getFriendIdFromFriendship(friendshipId: number): Promise<number> {
  const friendship = await FriendshipModel.findFriendship(friendshipId as any, 0);
  return friendship?.friend_id || 0;
}
