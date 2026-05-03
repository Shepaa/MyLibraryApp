import Database from 'better-sqlite3';
import { Book, BookData, BookStatus } from '../models/Book';
import { ConflictError, NotFoundError } from '../utils/AppError';
import { getDb } from '../db/Database';

export type BookUpdate = Partial<Pick<BookData, 'status'>>;

interface BookRow {
  id: string;
  external_id: string | null;
  created_at: string;
  title: string;
  authors: string | null;
  description: string | null;
  thumbnail: string | null;
  status: string;
}

function rowToBook(row: BookRow): Book {
  return new Book({
    id: row.id,
    externalId: row.external_id ?? undefined,
    createdAt: row.created_at,
    title: row.title,
    authors: row.authors ?? undefined,
    description: row.description ?? undefined,
    thumbnail: row.thumbnail ?? undefined,
    status: row.status as BookStatus,
  });
}

export class BookService {
  private readonly db: Database.Database;

  constructor(db: Database.Database = getDb()) {
    this.db = db;
  }

  public async init(): Promise<void> {}

  public getAll(userId: string): Book[] {
    const rows = this.db
      .prepare('SELECT * FROM books WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as BookRow[];
    return rows.map(rowToBook);
  }

  public getById(id: string, userId: string): Book | undefined {
    const row = this.db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?').get(id, userId) as
      | BookRow
      | undefined;
    return row ? rowToBook(row) : undefined;
  }

  public getByExternalId(externalId: string, userId: string): Book | undefined {
    const row = this.db.prepare('SELECT * FROM books WHERE external_id = ? AND user_id = ?').get(externalId, userId) as
      | BookRow
      | undefined;
    return row ? rowToBook(row) : undefined;
  }

  public create(book: Book, userId: string): Book {
    try {
      this.db
        .prepare(
          `INSERT INTO books (id, user_id, external_id, title, authors, description, thumbnail, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          book.id,
          userId,
          book.externalId || null,
          book.title,
          book.authors || null,
          book.description || null,
          book.thumbnail || null,
          book.status,
          book.createdAt.toISOString(),
        );
      return book;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'DB error';
      if (/UNIQUE/i.test(msg)) {
        throw new ConflictError(`Book with external_id ${book.externalId} already exists for this user`);
      }
      throw err;
    }
  }

  public update(id: string, userId: string, patch: BookUpdate): Book {
    const existing = this.getById(id, userId);
    if (!existing) throw new NotFoundError(`Book ${id} not found`);

    if (patch.status) {
      this.db
        .prepare(`UPDATE books SET status = ? WHERE id = ? AND user_id = ?`)
        .run(patch.status, id, userId);
      existing.status = patch.status;
    }

    return existing;
  }

  public delete(id: string, userId: string): boolean {
    const info = this.db.prepare('DELETE FROM books WHERE id = ? AND user_id = ?').run(id, userId);
    return info.changes > 0;
  }
}
