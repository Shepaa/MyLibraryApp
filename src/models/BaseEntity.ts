import { generateId } from '../utils/id';

export abstract class BaseEntity {
  public readonly id: string;
  public readonly createdAt: Date;

  protected constructor(id?: string, createdAt?: Date) {
    this.id = id ?? generateId();
    this.createdAt = createdAt ?? new Date();
  }

  public abstract toJSON(): Record<string, unknown>;
}
