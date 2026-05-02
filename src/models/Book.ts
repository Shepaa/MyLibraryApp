import { BaseEntity } from './BaseEntity';

export interface BookData {
  id?: string;
  createdAt?: string | Date;
  title: string;
  author: string;
  price: number;
  stock: number;
}

export class Book extends BaseEntity {
  public title: string;
  public author: string;
  public price: number;
  private _stock: number;

  constructor(data: BookData) {
    super(data.id, data.createdAt ? new Date(data.createdAt) : undefined);
    this.title = data.title;
    this.author = data.author;
    this.price = data.price;
    this._stock = data.stock;
  }

  public get stock(): number {
    return this._stock;
  }

  public increaseStock(amount: number): void {
    if (amount <= 0) throw new Error('Amount must be positive');
    this._stock += amount;
  }

  public decreaseStock(amount: number): void {
    if (amount <= 0) throw new Error('Amount must be positive');
    if (this._stock < amount) throw new Error(`Not enough stock for "${this.title}"`);
    this._stock -= amount;
  }

  public isAvailable(): boolean {
    return this._stock > 0;
  }

  public toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      title: this.title,
      author: this.author,
      price: this.price,
      stock: this._stock,
    };
  }

  public static fromJSON(raw: BookData): Book {
    return new Book(raw);
  }
}
