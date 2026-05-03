import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import { AppError } from '../utils/AppError';

let instance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (instance) return instance;

  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'store.sqlite');

  try {
    instance = new Database(dbPath);
    instance.pragma('journal_mode = WAL');
    instance.pragma('foreign_keys = ON');
    return instance;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown DB error';
    throw new AppError(`Failed to open SQLite at ${dbPath}: ${msg}`, 500);
  }
}

export function closeDb(): void {
  if (instance) {
    instance.close();
    instance = null;
  }
}
