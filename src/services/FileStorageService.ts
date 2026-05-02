import { promises as fs } from 'fs';
import * as path from 'path';
import { StorageService } from './StorageService';
import { AppError } from '../utils/AppError';

export class FileStorageService<T> extends StorageService<T> {
  private readonly filePath: string;

  constructor(resource: string, dataDir: string = path.resolve(process.cwd(), 'data')) {
    super(resource);
    this.filePath = path.join(dataDir, `${resource}.json`);
  }

  public async save(items: T[]): Promise<void> {
    try {
      await this.ensureDir();
      await fs.writeFile(this.filePath, JSON.stringify(items, null, 2), 'utf-8');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown write error';
      throw new AppError(`Failed to write storage "${this.resource}": ${msg}`, 500);
    }
  }

  public async load(): Promise<T[]> {
    try {
      await this.ensureDir();
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new AppError(
          `Storage file "${this.filePath}" must contain an array`,
          500,
        );
      }
      return parsed as T[];
    } catch (err) {
      const e = err as NodeJS.ErrnoException;
      if (e.code === 'ENOENT') {
        try {
          await this.save([]);
          return [];
        } catch (innerErr) {
          const msg = innerErr instanceof Error ? innerErr.message : 'Unknown error';
          throw new AppError(
            `Failed to bootstrap storage "${this.resource}": ${msg}`,
            500,
          );
        }
      }
      if (err instanceof AppError) throw err;
      const msg = err instanceof Error ? err.message : 'Unknown read error';
      throw new AppError(`Failed to read storage "${this.resource}": ${msg}`, 500);
    }
  }

  private async ensureDir(): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
  }
}
