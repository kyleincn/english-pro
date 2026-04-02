import { Request, Response } from 'express';
import * as ChallengeModel from '../models/Challenge';
import * as FriendshipModel from '../models/Friendship';
import * as UserModel from '../models/User';
import { createChallengeActivity } from '../models/ActivityFeed';

// =============================================
// 获取用户的挑战列表
// =============================================
export const getChallenges = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { status } = req.query;

    const challenges = await ChallengeModel.findByUserId(userId, status as string);

    res.json({
      challenges,
      total: challenges.length
    });
  } catch (error) {
    console.error('Get challenges error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取待处理的挑战
// =============================================
export const getPendingChallenges = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const challenges = await ChallengeModel.findPendingForUser(userId);

    res.json({
      challenges,
      total: challenges.length
    });
  } catch (error) {
    console.error('Get pending challenges error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取进行中的挑战
// =============================================
export const getActiveChallenges = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const challenges = await ChallengeModel.findActiveForUser(userId);

    res.json({
      challenges,
      total: challenges.length
    });
  } catch (error) {
    console.error('Get active challenges error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取挑战详情
// =============================================
export const getChallengeById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengeId } = req.params;

    const challengeIdNum = parseInt(challengeId);
    if (isNaN(challengeIdNum)) {
      res.status(400).json({ message: 'Invalid challenge ID' });
      return;
    }

    const challenge = await ChallengeModel.findById(challengeIdNum);
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found' });
      return;
    }

    // 检查用户是否为参与者
    if (challenge.challenger_id !== userId && challenge.challenged_id !== userId) {
      res.status(403).json({ message: 'Not authorized to view this challenge' });
      return;
    }

    res.json(challenge);
  } catch (error) {
    console.error('Get challenge error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 发起挑战
// =============================================
export const createChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengedId, challengeType, periodType, goal, scoreRule, rewardXp } = req.body;

    // 验证必填项
    if (!challengedId || !periodType || !goal || !scoreRule) {
      res.status(400).json({ message: 'Missing required fields' });
      return;
    }

    const challengedIdNum = parseInt(challengedId);
    if (isNaN(challengedIdNum)) {
      res.status(400).json({ message: 'Invalid challenged user ID' });
      return;
    }

    // 不能挑战自己
    if (userId === challengedIdNum) {
      res.status(400).json({ message: 'Cannot challenge yourself' });
      return;
    }

    // 检查目标用户是否存在
    const challenged = await UserModel.findById(challengedIdNum);
    if (!challenged) {
      res.status(404).json({ message: 'Challenged user not found' });
      return;
    }

    // 验证挑战类型
    const validChallengeType = challengeType === 'class' ? 'class' : 'friend';

    // 验证周期类型
    if (!['daily', 'weekly'].includes(periodType)) {
      res.status(400).json({ message: 'Invalid period type. Must be daily or weekly' });
      return;
    }

    // 验证评分规则
    if (!['words_count', 'days', 'accuracy'].includes(scoreRule)) {
      res.status(400).json({ message: 'Invalid score rule' });
      return;
    }

    // 验证目标值
    const goalNum = parseInt(goal);
    if (isNaN(goalNum) || goalNum <= 0) {
      res.status(400).json({ message: 'Invalid goal value' });
      return;
    }

    const challenge = await ChallengeModel.create({
      challengerId: userId,
      challengedId: challengedIdNum,
      challengeType: validChallengeType,
      periodType,
      goal: goalNum,
      scoreRule,
      rewardXp: rewardXp ? parseInt(rewardXp) : 100
    });

    res.status(201).json({
      message: 'Challenge created successfully',
      challenge
    });
  } catch (error) {
    console.error('Create challenge error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 接受挑战
// =============================================
export const acceptChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengeId } = req.params;

    const challengeIdNum = parseInt(challengeId);
    if (isNaN(challengeIdNum)) {
      res.status(400).json({ message: 'Invalid challenge ID' });
      return;
    }

    // 检查挑战是否存在且用户是被挑战者
    const challenge = await ChallengeModel.findById(challengeIdNum);
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found' });
      return;
    }

    if (challenge.challenged_id !== userId) {
      res.status(403).json({ message: 'You are not the challenged user' });
      return;
    }

    if (challenge.status !== 'pending') {
      res.status(400).json({ message: 'Challenge is not in pending status' });
      return;
    }

    await ChallengeModel.accept(challengeIdNum, userId);

    res.json({
      message: 'Challenge accepted successfully'
    });
  } catch (error) {
    console.error('Accept challenge error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 拒绝挑战
// =============================================
export const declineChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengeId } = req.params;

    const challengeIdNum = parseInt(challengeId);
    if (isNaN(challengeIdNum)) {
      res.status(400).json({ message: 'Invalid challenge ID' });
      return;
    }

    // 检查挑战是否存在且用户是被挑战者
    const challenge = await ChallengeModel.findById(challengeIdNum);
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found' });
      return;
    }

    if (challenge.challenged_id !== userId) {
      res.status(403).json({ message: 'You are not the challenged user' });
      return;
    }

    if (challenge.status !== 'pending') {
      res.status(400).json({ message: 'Challenge is not in pending status' });
      return;
    }

    await ChallengeModel.decline(challengeIdNum, userId);

    res.json({
      message: 'Challenge declined'
    });
  } catch (error) {
    console.error('Decline challenge error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 取消挑战（发起者）
// =============================================
export const cancelChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengeId } = req.params;

    const challengeIdNum = parseInt(challengeId);
    if (isNaN(challengeIdNum)) {
      res.status(400).json({ message: 'Invalid challenge ID' });
      return;
    }

    // 检查挑战是否存在且用户是发起者
    const challenge = await ChallengeModel.findById(challengeIdNum);
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found' });
      return;
    }

    if (challenge.challenger_id !== userId) {
      res.status(403).json({ message: 'You are not the challenger' });
      return;
    }

    if (challenge.status !== 'pending') {
      res.status(400).json({ message: 'Challenge is not in pending status' });
      return;
    }

    await ChallengeModel.cancel(challengeIdNum, userId);

    res.json({
      message: 'Challenge cancelled'
    });
  } catch (error) {
    console.error('Cancel challenge error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 更新挑战进度
// =============================================
export const updateProgress = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengeId } = req.params;
    const { progress } = req.body;

    const challengeIdNum = parseInt(challengeId);
    if (isNaN(challengeIdNum)) {
      res.status(400).json({ message: 'Invalid challenge ID' });
      return;
    }

    const progressNum = parseInt(progress);
    if (isNaN(progressNum) || progressNum < 0) {
      res.status(400).json({ message: 'Invalid progress value' });
      return;
    }

    // 检查挑战是否存在且用户是参与者
    const challenge = await ChallengeModel.findById(challengeIdNum);
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found' });
      return;
    }

    if (challenge.challenger_id !== userId && challenge.challenged_id !== userId) {
      res.status(403).json({ message: 'You are not a participant of this challenge' });
      return;
    }

    if (challenge.status !== 'active') {
      res.status(400).json({ message: 'Challenge is not active' });
      return;
    }

    await ChallengeModel.updateProgress(challengeIdNum, userId, progressNum);

    res.json({
      message: 'Progress updated successfully'
    });
  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 结算挑战
// =============================================
export const settleChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { challengeId } = req.params;

    const challengeIdNum = parseInt(challengeId);
    if (isNaN(challengeIdNum)) {
      res.status(400).json({ message: 'Invalid challenge ID' });
      return;
    }

    // 检查挑战是否存在且用户是参与者
    const challenge = await ChallengeModel.findById(challengeIdNum);
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found' });
      return;
    }

    if (challenge.challenger_id !== userId && challenge.challenged_id !== userId) {
      res.status(403).json({ message: 'You are not a participant of this challenge' });
      return;
    }

    if (challenge.status !== 'active') {
      res.status(400).json({ message: 'Challenge is not active' });
      return;
    }

    const result = await ChallengeModel.settle(challengeIdNum);

    // 更新挑战详情
    const updatedChallenge = await ChallengeModel.findById(challengeIdNum);

    // 生成动态
    if (result.winnerId) {
      await createChallengeActivity(
        result.winnerId,
        challengeIdNum,
        true,
        result.rewardXp
      );
    }
    if (result.loserId) {
      await createChallengeActivity(
        result.loserId,
        challengeIdNum,
        false,
        0
      );
    }

    res.json({
      message: 'Challenge settled successfully',
      result: {
        winnerId: result.winnerId,
        loserId: result.loserId,
        rewardXp: result.rewardXp,
        challenge: updatedChallenge
      }
    });
  } catch (error) {
    console.error('Settle challenge error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取挑战统计
// =============================================
export const getStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const stats = await ChallengeModel.getStats(userId);

    res.json(stats);
  } catch (error) {
    console.error('Get challenge stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// =============================================
// 获取连胜信息
// =============================================
export const getStreak = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const streak = await ChallengeModel.getStreak(userId);

    res.json(streak);
  } catch (error) {
    console.error('Get streak error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
