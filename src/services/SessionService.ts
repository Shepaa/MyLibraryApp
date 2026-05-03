import Database from 'better-sqlite3';
import { getDb } from '../db/Database';

interface SessionRow {
  token_hash: string;
  user_id: string;
  created_at: string;
  expires_at: string;
}

export class SessionService {
  private readonly db: Database.Database;

  constructor(db: Database.Database = getDb()) {
    this.db = db;
  }

  public create(tokenHash: string, userId: string, ttlMs: number): Date {
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + ttlMs);

    this.db
      .prepare(
        'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
      )
      .run(tokenHash, userId, createdAt.toISOString(), expiresAt.toISOString());

    return expiresAt;
  }

  public getUserIdByTokenHash(tokenHash: string): string | undefined {
    const row = this.db
      .prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?')
      .get(tokenHash, new Date().toISOString()) as { user_id: string } | undefined;

    return row?.user_id;
  }

  public delete(tokenHash: string): void {
    this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }

  public purgeExpired(): void {
    this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  }
}
