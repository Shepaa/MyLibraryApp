import { UserService } from './UserService';
import { SessionService } from './SessionService';
import { User } from '../models/User';
import { hashPassword, comparePassword, hashToken } from '../utils/hash';
import { UnauthorizedError, ValidationError } from '../utils/AppError';

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: Date;
}

export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
  ) {}

  public async register(name: string, email: string, password: string): Promise<AuthSession> {
    if (!name || !email || !password) throw new ValidationError('Missing required fields');
    
    const passwordHash = await hashPassword(password);
    const user = new User({ name, email, passwordHash });
    this.userService.create(user);

    return this.login(email, password);
  }

  public async login(email: string, password: string): Promise<AuthSession> {
    const user = this.userService.getByEmail(email);
    if (!user) throw new UnauthorizedError('Invalid email or password');

    const ok = await comparePassword(password, user.passwordHash);
    if (!ok) throw new UnauthorizedError('Invalid email or password');

    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const tokenHash = hashToken(token);
    
    // 24 hours TTL
    const expiresAt = this.sessionService.create(tokenHash, user.id, 1000 * 60 * 60 * 24);

    return { user, token, expiresAt };
  }

  public logout(token: string): void {
    this.sessionService.delete(hashToken(token));
  }

  public validateToken(token: string): User | undefined {
    const userId = this.sessionService.getUserIdByTokenHash(hashToken(token));
    if (!userId) return undefined;
    return this.userService.getById(userId);
  }
}
