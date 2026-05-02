export interface PaymentResult {
  success: boolean;
  method: string;
  amount: number;
  message: string;
  reference: string;
}

export abstract class Payment {
  protected readonly amount: number;

  protected constructor(amount: number) {
    if (amount <= 0) throw new Error('Payment amount must be positive');
    this.amount = amount;
  }

  public abstract pay(): PaymentResult;

  public abstract get method(): string;
}
