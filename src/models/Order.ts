import { BaseEntity } from './BaseEntity';
import { Book } from './Book';

export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export interface OrderItem {
  bookId: string;
  title: string;
  price: number;
  quantity: number;
}

export interface OrderData {
  id?: string;
  createdAt?: string | Date;
  userId: string;
  items: OrderItem[];
  status?: OrderStatus;
  paymentMethod?: string;
}

export class Order extends BaseEntity {
  public readonly userId: string;
  private _items: OrderItem[];
  private _status: OrderStatus;
  private _paymentMethod: string | null;

  constructor(data: OrderData) {
    super(data.id, data.createdAt ? new Date(data.createdAt) : undefined);
    this.userId = data.userId;
    this._items = [...data.items];
    this._status = data.status ?? 'pending';
    this._paymentMethod = data.paymentMethod ?? null;
  }

  public get items(): ReadonlyArray<OrderItem> {
    return this._items;
  }

  public get status(): OrderStatus {
    return this._status;
  }

  public get paymentMethod(): string | null {
    return this._paymentMethod;
  }

  public addBook(book: Book, quantity: number): void {
    if (quantity <= 0) throw new Error('Quantity must be positive');
    const existing = this._items.find((it) => it.bookId === book.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      this._items.push({
        bookId: book.id,
        title: book.title,
        price: book.price,
        quantity,
      });
    }
  }

  public getTotal(): number {
    return this._items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  public markPaid(method: string): void {
    if (this._status === 'paid') throw new Error('Order already paid');
    if (this._status === 'cancelled') throw new Error('Order is cancelled');
    this._status = 'paid';
    this._paymentMethod = method;
  }

  public cancel(): void {
    if (this._status === 'paid') throw new Error('Cannot cancel a paid order');
    this._status = 'cancelled';
  }

  public toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      userId: this.userId,
      items: this._items,
      status: this._status,
      paymentMethod: this._paymentMethod,
      total: this.getTotal(),
    };
  }

  public static fromJSON(raw: OrderData): Order {
    return new Order(raw);
  }
}
