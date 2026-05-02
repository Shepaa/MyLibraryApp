import { Order, OrderData } from '../models/Order';
import { Book } from '../models/Book';
import { IRepository } from '../interfaces/IRepository';
import { FileStorageService } from './FileStorageService';
import { BookService } from './BookService';
import { UserService } from './UserService';
import { Payment, PaymentResult } from '../payments/Payment';
import { Dictionary } from '../types/dictionary';
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../utils/AppError';

export interface CreateOrderInput {
  userId: string;
  items: Array<{ bookId: string; quantity: number }>;
}

export type OrderUpdate = Partial<Pick<OrderData, 'status' | 'paymentMethod'>>;

export class OrderService implements IRepository<Order, OrderUpdate> {
  private orders: Dictionary<Order> = {};
  private readonly storage: FileStorageService<OrderData>;
  private readonly bookService: BookService;
  private readonly userService: UserService;
  private loaded: boolean = false;

  constructor(
    bookService: BookService,
    userService: UserService,
    storage?: FileStorageService<OrderData>,
  ) {
    this.bookService = bookService;
    this.userService = userService;
    this.storage = storage ?? new FileStorageService<OrderData>('orders');
  }

  public async init(): Promise<void> {
    if (this.loaded) return;
    const raw = await this.storage.load();
    this.orders = {};
    raw.forEach((data) => {
      const order = Order.fromJSON(data);
      this.orders[order.id] = order;
    });
    this.loaded = true;
  }

  public getAll(): Order[] {
    return Object.values(this.orders);
  }

  public getById(id: string): Order | undefined {
    return this.orders[id];
  }

  public getByUser(userId: string): Order[] {
    return this.getAll().filter((o) => o.userId === userId);
  }

  public placeOrder(input: CreateOrderInput): Order {
    const user = this.userService.getById(input.userId);
    if (!user) throw new NotFoundError(`User ${input.userId} not found`);
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new ValidationError('Order must contain at least one item');
    }

    const order = new Order({ userId: user.id, items: [] });

    input.items.forEach(({ bookId, quantity }) => {
      const book: Book | undefined = this.bookService.getById(bookId);
      if (!book) throw new NotFoundError(`Book ${bookId} not found`);
      if (typeof quantity !== 'number' || quantity <= 0) {
        throw new ValidationError(`Quantity for book ${bookId} must be a positive number`);
      }
      if (book.stock < quantity) {
        throw new ValidationError(`Not enough stock for "${book.title}"`);
      }
      book.decreaseStock(quantity);
      order.addBook(book, quantity);
    });

    this.orders[order.id] = order;
    void this.persist();
    void this.bookService.persist();
    return order;
  }

  public payOrder(
    orderId: string,
    payment: Payment,
  ): { order: Order; result: PaymentResult } {
    const order = this.getById(orderId);
    if (!order) throw new NotFoundError(`Order ${orderId} not found`);
    const result = payment.pay();
    if (!result.success) throw new AppError('Payment failed', 402);
    order.markPaid(result.method);
    void this.persist();
    return { order, result };
  }

  public create(order: Order): Order {
    if (this.orders[order.id]) {
      throw new ConflictError(`Order with id ${order.id} already exists`);
    }
    this.orders[order.id] = order;
    void this.persist();
    return order;
  }

  public update(id: string, _patch: OrderUpdate): Order {
    const order = this.getById(id);
    if (!order) throw new NotFoundError(`Order ${id} not found`);
    return order;
  }

  public delete(id: string): boolean {
    if (!this.orders[id]) return false;
    delete this.orders[id];
    void this.persist();
    return true;
  }

  public async persist(): Promise<void> {
    const data = this.getAll().map((o) => o.toJSON() as unknown as OrderData);
    await this.storage.save(data);
  }
}
