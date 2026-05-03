import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';
import { UnauthorizedError } from '../utils/AppError';

export const authenticate = (authService: AuthService) => (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.split(' ')[1];
  const user = authService.validateToken(token);
  if (user) {
    (req as any).user = user;
  }
  next();
};

export const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  if (!(req as any).user) {
    throw new UnauthorizedError('Authentication required');
  }
  next();
};
