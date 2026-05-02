import express, { Application, Request, Response, NextFunction } from 'express';

import { BookService } from './services/BookService';
import { UserService } from './services/UserService';
import { OrderService } from './services/OrderService';

import { BookController } from './controllers/BookController';
import { UserController } from './controllers/UserController';
import { OrderController } from './controllers/OrderController';

import { errorHandler, notFoundHandler } from './middleware/errorHandler';

function corsMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (_req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
}

async function bootstrap(): Promise<void> {
  try {
    const bookService = new BookService();
    const userService = new UserService();
    const orderService = new OrderService(bookService, userService);

    await Promise.all([bookService.init(), userService.init(), orderService.init()]);

    const bookCtrl = new BookController(bookService);
    const userCtrl = new UserController(userService);
    const orderCtrl = new OrderController(orderService);

    const app: Application = express();
    app.use(corsMiddleware);
    app.use(express.json());

    app.get('/', (_req, res) => {
      res.json({
        name: 'Book Store Management API',
        endpoints: [
          'GET    /books',
          'GET    /books/:id',
          'POST   /books',
          'PUT    /books/:id',
          'DELETE /books/:id',
          'GET    /users',
          'GET    /users/:id',
          'POST   /users',
          'PUT    /users/:id',
          'DELETE /users/:id',
          'GET    /orders',
          'GET    /orders/:id',
          'POST   /orders',
          'POST   /orders/:id/pay',
        ],
      });
    });

    app.get('/books', bookCtrl.list);
    app.get('/books/:id', bookCtrl.getOne);
    app.post('/books', bookCtrl.create);
    app.put('/books/:id', bookCtrl.update);
    app.delete('/books/:id', bookCtrl.remove);

    app.get('/users', userCtrl.list);
    app.get('/users/:id', userCtrl.getOne);
    app.post('/users', userCtrl.create);
    app.put('/users/:id', userCtrl.update);
    app.delete('/users/:id', userCtrl.remove);

    app.get('/orders', orderCtrl.list);
    app.get('/orders/:id', orderCtrl.getOne);
    app.post('/orders', orderCtrl.create);
    app.post('/orders/:id/pay', orderCtrl.pay);

    app.use(notFoundHandler);
    app.use(errorHandler);

    const port = Number(process.env.PORT ?? 3000);
    app.listen(port, () => {
      console.log(`Book Store API running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    throw err;
  }
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
