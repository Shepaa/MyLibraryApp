import { Request, Response, NextFunction } from 'express';
import { UserService, UserUpdate } from '../services/UserService';
import { User } from '../models/User';
import { NotFoundError, ValidationError } from '../utils/AppError';

export class UserController {
  private readonly userService: UserService;

  constructor(userService: UserService) {
    this.userService = userService;
  }

  public list = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const users = this.userService.getAll().map((u) => u.toPublicJSON());
      res.json(users);
    } catch (err) {
      next(err);
    }
  };

  public getOne = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = this.userService.getById(req.params.id);
      if (!user) throw new NotFoundError('User not found');
      res.json(user.toPublicJSON());
    } catch (err) {
      next(err);
    }
  };

  public create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { name, email, password } = req.body as {
        name?: string;
        email?: string;
        password?: string;
      };
      if (!name || !email || !password) {
        throw new ValidationError('name, email, password are required');
      }
      const user = new User({ name, email, password });
      this.userService.create(user);
      res.status(201).json(user.toPublicJSON());
    } catch (err) {
      next(err);
    }
  };

  public update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const patch = req.body as UserUpdate;
      const updated = this.userService.update(req.params.id, patch);
      res.json(updated.toPublicJSON());
    } catch (err) {
      next(err);
    }
  };

  public remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const ok = this.userService.delete(req.params.id);
      if (!ok) throw new NotFoundError('User not found');
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
