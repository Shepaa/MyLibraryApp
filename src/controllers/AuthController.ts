import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, email, password } = req.body;
      const session = await this.authService.register(name, email, password);
      res.status(201).json({
        user: session.user.toJSON(),
        token: session.token,
        expiresAt: session.expiresAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;
      const session = await this.authService.login(email, password);
      res.json({
        user: session.user.toJSON(),
        token: session.token,
        expiresAt: session.expiresAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  };

  public logout = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (token) this.authService.logout(token);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public me = (req: Request, res: Response): void => {
    res.json((req as any).user.toJSON());
  };
}
