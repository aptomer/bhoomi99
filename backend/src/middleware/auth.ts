import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type UserRole = 'Guest' | 'Buyer' | 'Seller' | 'Admin';

export interface AuthUser {
  userId: number;
  fullName: string;
  phoneNumber: string;
  role: UserRole;
  ratingScore: number;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET = process.env.JWT_SECRET || 'bhoomi99_dev_jwt_secret';

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = jwt.verify(token, JWT_SECRET) as AuthUser;
    } catch {
      req.user = undefined;
    }
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    optionalAuth(req, res, () => {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required. Please register or log in.' });
        return;
      }
      if (!allowedRoles.includes(req.user.role)) {
        res.status(403).json({ error: `Access denied. Required role: ${allowedRoles.join(' or ')}` });
        return;
      }
      next();
    });
  };
}
