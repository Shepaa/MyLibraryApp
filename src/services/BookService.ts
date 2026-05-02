import { Book, BookData } from '../models/Book';
import { IRepository } from '../interfaces/IRepository';
import { FileStorageService } from './FileStorageService';
import { Dictionary } from '../types/dictionary';
import { ConflictError, NotFoundError } from '../utils/AppError';

export type BookUpdate = Partial<Omit<BookData, 'id' | 'createdAt'>>;

export class BookService implements IRepository<Book, BookUpdate> {
  private books: Dictionary<Book> = {};
  private readonly storage: FileStorageService<BookData>;
  private loaded: boolean = false;

  constructor(storage?: FileStorageService<BookData>) {
    this.storage = storage ?? new FileStorageService<BookData>('books');
  }

  public async init(): Promise<void> {
    if (this.loaded) return;
    const raw = await this.storage.load();
    this.books = {};
    raw.forEach((data) => {
      const book = Book.fromJSON(data);
      this.books[book.id] = book;
    });
    this.loaded = true;
  }

  public getAll(): Book[] {
    return Object.values(this.books);
  }

  public getById(id: string): Book | undefined {
    return this.books[id];
  }

  public search(term: string): Book[] {
    const t = term.toLowerCase();
    return this.getAll().filter(
      (b) => b.title.toLowerCase().includes(t) || b.author.toLowerCase().includes(t),
    );
  }

  public sortedByPrice(direction: 'asc' | 'desc' = 'asc'): Book[] {
    return this.getAll().sort((a, b) =>
      direction === 'asc' ? a.price - b.price : b.price - a.price,
    );
  }

  public titles(): string[] {
    return this.getAll().map((b) => b.title);
  }

  public create(book: Book): Book {
    if (this.books[book.id]) {
      throw new ConflictError(`Book with id ${book.id} already exists`);
    }
    this.books[book.id] = book;
    void this.persist();
    return book;
  }

  public update(id: string, patch: BookUpdate): Book {
    const book = this.books[id];
    if (!book) throw new NotFoundError(`Book ${id} not found`);
    if (patch.title !== undefined) book.title = patch.title;
    if (patch.author !== undefined) book.author = patch.author;
    if (patch.price !== undefined) book.price = patch.price;
    if (patch.stock !== undefined) {
      const diff = patch.stock - book.stock;
      if (diff > 0) book.increaseStock(diff);
      else if (diff < 0) book.decreaseStock(-diff);
    }
    void this.persist();
    return book;
  }

  public delete(id: string): boolean {
    if (!this.books[id]) return false;
    delete this.books[id];
    void this.persist();
    return true;
  }

  public async persist(): Promise<void> {
    const data = this.getAll().map((b) => b.toJSON() as unknown as BookData);
    await this.storage.save(data);
  }
}
