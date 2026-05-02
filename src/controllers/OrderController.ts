import { Request, Response, NextFunction } from 'express';
import { OrderService } from '../services/OrderService';
import { CardPayment } from '../payments/CardPayment';
import { CashPayment } from '../payments/CashPayment';
import { Payment } from '../payments/Payment';
import { NotFoundError, ValidationError } from '../utils/AppError';

interface PaymentBody {
  method: 'card' | 'cash';
  cardNumber?: string;
  cardHolder?: string;
  tendered?: number;
}

export class OrderController {
  private readonly orderService: OrderService;

  constructor(orderService: OrderService) {
    this.orderService = orderService;
  }

  public list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const userId = req.query.userId as string | undefined;
      const orders = userId
        ? this.orderService.getByUser(userId)
        : this.orderService.getAll();
      res.json(orders.map((o) => o.toJSON()));
    } catch (err) {
      next(err);
    }
  };

  public getOne = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const order = this.orderService.getById(req.params.id);
      if (!order) throw new NotFoundError('Order not found');
      res.json(order.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { userId, items } = req.body as {
        userId?: string;
        items?: Array<{ bookId: string; quantity: number }>;
      };
      if (!userId || !Array.isArray(items)) {
        throw new ValidationError('userId and items[] are required');
      }
      const order = this.orderService.placeOrder({ userId, items });
      res.status(201).json(order.toJSON());
    } catch (err) {
      next(err);
    }
  };

  public pay = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const order = this.orderService.getById(req.params.id);
      if (!order) throw new NotFoundError('Order not found');
      const body = req.body as PaymentBody;
      const total = order.getTotal();
      const payment: Payment =
        body.method === 'card'
          ? new CardPayment(total, body.cardNumber ?? '', body.cardHolder ?? '')
          : new CashPayment(total, body.tendered ?? 0);
      const { order: updated, result } = this.orderService.payOrder(order.id, payment);
      res.json({ order: updated.toJSON(), payment: result });
    } catch (err) {
      next(err);
    }
  };
}
