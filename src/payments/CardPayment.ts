import { Payment, PaymentResult } from './Payment';
import { generateId } from '../utils/id';

export class CardPayment extends Payment {
  private readonly cardNumber: string;
  private readonly cardHolder: string;

  constructor(amount: number, cardNumber: string, cardHolder: string) {
    super(amount);
    if (!/^\d{12,19}$/.test(cardNumber.replace(/\s+/g, ''))) {
      throw new Error('Invalid card number');
    }
    this.cardNumber = cardNumber.replace(/\s+/g, '');
    this.cardHolder = cardHolder;
  }

  public get method(): string {
    return 'card';
  }

  public pay(): PaymentResult {
    const masked = `**** **** **** ${this.cardNumber.slice(-4)}`;
    return {
      success: true,
      method: this.method,
      amount: this.amount,
      message: `Charged ${this.amount.toFixed(2)} to card ${masked} (${this.cardHolder})`,
      reference: generateId(),
    };
  }
}
