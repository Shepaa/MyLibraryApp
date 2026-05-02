import { Payment, PaymentResult } from './Payment';
import { generateId } from '../utils/id';

export class CashPayment extends Payment {
  private readonly tendered: number;

  constructor(amount: number, tendered: number) {
    super(amount);
    if (tendered < amount) {
      throw new Error(`Cash tendered (${tendered}) is less than amount (${amount})`);
    }
    this.tendered = tendered;
  }

  public get method(): string {
    return 'cash';
  }

  public pay(): PaymentResult {
    const change = this.tendered - this.amount;
    return {
      success: true,
      method: this.method,
      amount: this.amount,
      message: `Received ${this.tendered.toFixed(2)} cash, change ${change.toFixed(2)}`,
      reference: generateId(),
    };
  }
}
