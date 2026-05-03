import express, { Application } from 'express';
import cors from 'cors';

import { runMigrations } from './db/migrate';

import { BookService } from './services/BookService';
import { UserService } from './services/UserService';
import { SessionService } from './services/SessionService';
import { AuthService } from './services/AuthService';

import { BookController } from './controllers/BookController';
import { AuthController } from './controllers/AuthController';

import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authenticate, requireAuth } from './middleware/auth';

async function bootstrap(): Promise<void> {
  // 1. Open DB and run migrations
  runMigrations();

  // 2. Build services
  const bookService = new BookService();
  const userService = new UserService();
  const sessionService = new SessionService();
  const authService = new AuthService(userService, sessionService);

  await bookService.init();

  // 3. Controllers
  const bookCtrl = new BookController(bookService);
  const authCtrl = new AuthController(authService);

  // 4. App
  const app: Application = express();

  app.use(cors());
  app.use(express.json());
  app.use(authenticate(authService));

  app.get('/', (_req, res) => {
    res.json({
      name: 'Personal Bookshelf API',
      endpoints: [
        'POST   /auth/register  - Create account',
        'POST   /auth/login     - Sign in',
        'GET    /auth/me        - Get current user (auth)',
        'GET    /books          - Get my books (auth)',
        'GET    /books/search   - Search books in Google Books',
        'POST   /books          - Save a book (auth)',
        'PATCH  /books/:id      - Update status (auth)',
        'DELETE /books/:id      - Remove book (auth)',
      ],
    });
  });

  // Auth
  app.post('/auth/register', authCtrl.register);
  app.post('/auth/login', authCtrl.login);
  app.post('/auth/logout', authCtrl.logout);
  app.get('/auth/me', requireAuth, authCtrl.me);

  // Books
  app.get('/books', requireAuth, bookCtrl.list);
  app.get('/books/search', bookCtrl.searchExternal);
  app.get('/books/:id', requireAuth, bookCtrl.getOne);
  app.post('/books', requireAuth, bookCtrl.create);
  app.patch('/books/:id', requireAuth, bookCtrl.update);
  app.delete('/books/:id', requireAuth, bookCtrl.remove);

  app.use(notFoundHandler);
  app.use(errorHandler);

  // Periodic cleanup of expired sessions
  setInterval(() => sessionService.purgeExpired(), 1000 * 60 * 60).unref();

  const port = Number(process.env.PORT ?? 3000);
  const server = app.listen(port, () => {
    console.log(`Personal Bookshelf API running on http://localhost:${port}`);
  });

  const shutdown = () => {
    console.log('Shutting down...');
    server.close(() => {
      import('./db/Database').then(({ closeDb }) => {
        closeDb();
        process.exit(0);
      });
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
