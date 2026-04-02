import { Request, Response } from 'express';
import * as UserModel from '../models/User';
import { generateToken, generateGuestToken } from '../utils/jwt';
import { cache } from '../utils/redis';
import crypto from 'crypto';

// 注册（简化版：只需邮箱+密码）
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, username } = req.body;

    // 验证必填输入
    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Invalid email format' });
      return;
    }

    // 验证密码强度
    if (password.length < 6 || password.length > 20) {
      res.status(400).json({ message: 'Password must be 6-20 characters' });
      return;
    }

    // 验证密码强度：必须包含字母和数字
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    if (!hasLetter || !hasNumber) {
      res.status(400).json({ message: 'Password must contain both letters and numbers' });
      return;
    }

    // 检查邮箱是否已存在
    const exists = await UserModel.emailExists(email);
    if (exists) {
      res.status(409).json({ message: 'Email already registered' });
      return;
    }

    // 如果提供了username则使用，否则从邮箱生成
    const finalUsername = username || email.split('@')[0];

    // 创建用户
    const user = await UserModel.create({ email, password, username: finalUsername });

    // 生成JWT
    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username
    });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        total_words: user.total_words,
        streak_days: user.streak_days
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 登录
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // 验证输入
    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    // 查找用户
    const user = await UserModel.findByEmail(email);
    if (!user) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    // 验证密码
    const isValid = await UserModel.verifyPassword(password, user.password_hash);
    if (!isValid) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    // 生成JWT
    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar_url: user.avatar_url,
        total_words: user.total_words,
        streak_days: user.streak_days
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 获取当前用户信息
export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      avatar_url: user.avatar_url,
      total_words: user.total_words,
      streak_days: user.streak_days,
      last_study_date: user.last_study_date,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 发送密码重置验证码
export const sendVerificationCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    // 验证输入
    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Invalid email format' });
      return;
    }

    // 检查邮箱是否存在
    const user = await UserModel.findByEmail(email);
    if (!user) {
      // 为了安全，不暴露邮箱是否存在，但仍返回成功
      res.json({ message: 'If the email exists, a verification code has been sent' });
      return;
    }

    // 生成6位随机验证码（使用crypto增强随机性）
    const code = crypto.randomInt(100000, 999999).toString();
    
    // 存入Redis，5分钟有效期
    const key = `reset:code:${email}`;
    await cache.set(key, code, 300);

    // 打印到控制台（开发环境）
    console.log(`📧 Password reset code for ${email}: ${code}`);
    
    // TODO: 生产环境应发送真实邮件
    // await sendEmail(email, 'Password Reset Code', `Your verification code is: ${code}`);

    res.json({ message: 'Verification code has been sent' });
  } catch (error) {
    console.error('Send verification code error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 重置密码
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, code, newPassword } = req.body;

    // 验证输入
    if (!email || !code || !newPassword) {
      res.status(400).json({ message: 'Email, code and new password are required' });
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Invalid email format' });
      return;
    }

    // 验证密码长度
    if (newPassword.length < 6 || newPassword.length > 20) {
      res.status(400).json({ message: 'New password must be 6-20 characters' });
      return;
    }

    // 检查用户是否存在
    const user = await UserModel.findByEmail(email);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // 从Redis获取并验证验证码
    const key = `reset:code:${email}`;
    const storedCode = await cache.get<string>(key);

    if (!storedCode) {
      res.status(400).json({ message: 'Verification code has expired or is invalid' });
      return;
    }

    if (storedCode !== code) {
      res.status(400).json({ message: 'Invalid verification code' });
      return;
    }

    // 更新用户密码
    await UserModel.updatePassword(user.id, newPassword);

    // 删除已使用的验证码
    await cache.del(key);

    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 创建游客会话
export const createGuestSession = async (req: Request, res: Response): Promise<void> => {
  try {
    // 生成唯一的游客ID（使用crypto增强随机性）
    const randomBytes = crypto.randomBytes(8).toString('hex');
    const guestId = `guest_${Date.now()}_${randomBytes}`;
    
    // 生成游客token
    const token = generateGuestToken(guestId);
    
    // 存储游客元数据到Redis
    const guestMeta = {
      guestId,
      createdAt: new Date().toISOString()
    };
    
    // 游客token有效期为7天
    const expiresIn = parseInt(process.env.GUEST_TOKEN_EXPIRES_IN || '604800', 10);
    await cache.set(`guest:${guestId}`, JSON.stringify(guestMeta), expiresIn);

    res.status(201).json({
      message: 'Guest session created successfully',
      token,
      guestId,
      expiresIn: expiresIn,
      isGuest: true
    });
  } catch (error) {
    console.error('Create guest session error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 游客转换为正式用户
export const convertGuestToUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, username } = req.body;
    const guestTokenId = req.user?.guestTokenId;

    // 验证必填输入
    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Invalid email format' });
      return;
    }

    // 验证密码强度
    if (password.length < 6 || password.length > 20) {
      res.status(400).json({ message: 'Password must be 6-20 characters' });
      return;
    }

    // 验证密码强度：必须包含字母和数字
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    if (!hasLetter || !hasNumber) {
      res.status(400).json({ message: 'Password must contain both letters and numbers' });
      return;
    }

    // 验证是游客token
    if (!guestTokenId) {
      res.status(403).json({ message: 'Only guest accounts can be converted' });
      return;
    }

    // 检查邮箱是否已存在
    const exists = await UserModel.emailExists(email);
    if (exists) {
      res.status(409).json({ message: 'Email already registered' });
      return;
    }

    // 创建正式用户
    const finalUsername = username || email.split('@')[0];
    const user = await UserModel.create({ email, password, username: finalUsername });

    // 生成正式用户token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username
    });

    // 清除游客会话
    await cache.del(`guest:${guestTokenId}`);

    res.status(201).json({
      message: 'Guest account converted to user successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        total_words: user.total_words,
        streak_days: user.streak_days
      }
    });
  } catch (error) {
    console.error('Convert guest to user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
