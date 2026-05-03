import Database from 'better-sqlite3';
import { User, UserData } from '../models/User';
import { getDb } from '../db/Database';
import { ConflictError, NotFoundError } from '../utils/AppError';

export type UserUpdate = Partial<Omit<UserData, 'id' | 'createdAt' | 'passwordHash'>>;

interface UserRow {
  id: string;
  created_at: string;
  name: string;
  email: string;
  password_hash: string;
  avatar: string | null;
}

function rowToUser(row: UserRow): User {
  return new User({
    id: row.id,
    createdAt: row.created_at,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    avatar: row.avatar,
  });
}

export class UserService {
  private readonly db: Database.Database;

  constructor(db: Database.Database = getDb()) {
    this.db = db;
  }

  public getByEmail(email: string): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    return row ? rowToUser(row) : undefined;
  }

  public getById(id: string): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row ? rowToUser(row) : undefined;
  }

  public create(user: User): User {
    try {
      this.db
        .prepare(
          'INSERT INTO users (id, created_at, name, email, password_hash, avatar) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(
          user.id,
          user.createdAt.toISOString(),
          user.name,
          user.email,
          user.passwordHash,
          user.avatar,
        );
      return user;
    } catch (err) {
      if (err instanceof Error && err.message.includes('UNIQUE')) {
        throw new ConflictError(`User with email ${user.email} already exists`);
      }
      throw err;
    }
  }

  public update(id: string, patch: UserUpdate): User {
    const existing = this.getById(id);
    if (!existing) throw new NotFoundError('User not found');

    const next = {
      name: patch.name ?? existing.name,
      email: patch.email ?? existing.email,
      avatar: patch.avatar !== undefined ? patch.avatar : existing.avatar,
    };

    this.db
      .prepare('UPDATE users SET name = ?, email = ?, avatar = ? WHERE id = ?')
      .run(next.name, next.email, next.avatar, id);

    return new User({ ...existing, ...next, passwordHash: existing.passwordHash });
  }
}
