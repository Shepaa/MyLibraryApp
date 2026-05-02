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
      const sort = req.query.sort as string | undefined;
      const search = req.query.q as string | undefined;
      let books = this.bookService.getAll();
      if (search) books = this.bookService.search(search);
      if (sort === 'price_asc') books = this.bookService.sortedByPrice('asc');
      if (sort === 'price_desc') books = this.bookService.sortedByPrice('desc');
      res.json(books.map((b) => b.toJSON()));
    } catch (err) {
      next(err);
    }
  };

  public getOne = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const book = this.bookService.getById(req.params.id);
      if (!book) throw new NotFoundError('Book not found');
      res.json(book.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { title, author, price, stock } = req.body as {
        title?: string;
        author?: string;
        price?: number;
        stock?: number;
      };
      if (!title || !author || typeof price !== 'number' || typeof stock !== 'number') {
        throw new ValidationError(
          'title, author, price (number), stock (number) are required',
        );
      }
      const book = new Book({ title, author, price, stock });
      this.bookService.create(book);
      res.status(201).json(book.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const patch = req.body as BookUpdate;
      const updated = this.bookService.update(req.params.id, patch);
      res.json(updated.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const ok = this.bookService.delete(req.params.id);
      if (!ok) throw new NotFoundError('Book not found');
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
