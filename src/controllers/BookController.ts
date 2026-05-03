import { Request, Response, NextFunction } from 'express';
import { BookService, BookUpdate } from '../services/BookService';
import { Book } from '../models/Book';
import { ValidationError, NotFoundError } from '../utils/AppError';

export class BookController {
  private readonly bookService: BookService;

  constructor(bookService: BookService) {
    this.bookService = bookService;
  }

  public list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = (req as any).user;
      const books = this.bookService.getAll(user.id);
      res.json(books.map((b) => b.toJSON()));
    } catch (err) {
      next(err);
    }
  };

  public searchExternal = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      if (!query) throw new ValidationError('Query parameter "q" is required');

      const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=10`);
      const data = await response.json() as any;

      const items = (data.items || []).map((item: any) => {
        const info = item.volumeInfo;
        return {
          externalId: item.id,
          title: info.title,
          authors: info.authors ? info.authors.join(', ') : 'Unknown Author',
          description: info.description || '',
          thumbnail: info.imageLinks?.thumbnail || '',
        };
      });

      res.json(items);
    } catch (err) {
      next(err);
    }
  };

  public getOne = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = (req as any).user;
      const book = this.bookService.getById(req.params.id, user.id);
      if (!book) throw new NotFoundError('Book not found');
      res.json(book.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = (req as any).user;
      const { title, externalId, authors, description, thumbnail, status } = req.body as any;
      
      if (!title) throw new ValidationError('Title is required');

      // Проверяем, не сохранена ли уже эта книга этим пользователем
      if (externalId) {
        const existing = this.bookService.getByExternalId(externalId, user.id);
        if (existing) {
          res.json(existing.toJSON());
          return;
        }
      }

      const book = new Book({
        title,
        externalId,
        authors,
        description,
        thumbnail,
        status: status || 'want_to_read',
      });

      this.bookService.create(book, user.id);
      res.status(201).json(book.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = (req as any).user;
      const patch = req.body as BookUpdate;
      const updated = this.bookService.update(req.params.id, user.id, patch);
      res.json(updated.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = (req as any).user;
      const ok = this.bookService.delete(req.params.id, user.id);
      if (!ok) throw new NotFoundError('Book not found');
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
