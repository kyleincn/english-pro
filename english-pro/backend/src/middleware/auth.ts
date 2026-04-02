import { Request, Response, NextFunction } from 'express';
import { verifyToken, JWTPayload } from '../utils/jwt';

// 扩展Express Request类型
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

// 认证中间件（仅允许注册用户，不允许游客）
export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Access token is required' });
      return;
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    
    // 不允许游客token访问需要认证的接口
    if (payload.isGuest) {
      res.status(403).json({ message: 'Guest access denied. Please register or login.' });
      return;
    }
    
    req.user = payload;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// 可选认证中间件（允许游客或未登录）
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = verifyToken(token);
      req.user = payload;
    }
    
    next();
  } catch {
    next();
  }
};

// 游客认证中间件（仅允许游客）
export const guestOnly = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Access token is required' });
      return;
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    
    // 必须验证是游客token
    if (!payload.isGuest) {
      res.status(403).json({ message: 'This endpoint is for guests only' });
      return;
    }
    
    req.user = payload;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};
