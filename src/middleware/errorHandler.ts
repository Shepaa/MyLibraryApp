import { Request, Response, NextFunction } from 'express';
import { AppError, AppErrorBody } from '../utils/AppError';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: AppErrorBody = err.toJSON();
    res.status(body.status).json(body);
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  const body: AppErrorBody = { message, status: 500 };
  console.error('[ErrorHandler]', err);
  res.status(500).json(body);
}

export function notFoundHandler(_req: Request, res: Response): void {
  const body: AppErrorBody = { message: 'Route not found', status: 404 };
  res.status(404).json(body);
}
