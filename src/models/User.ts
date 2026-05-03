import { BaseEntity } from './BaseEntity';

export interface UserData {
  id?: string;
  createdAt?: string | Date;
  name: string;
  email: string;
  passwordHash: string;
  avatar?: string | null;
}

export class User extends BaseEntity {
  public name: string;
  public email: string;
  public passwordHash: string;
  public avatar: string | null;

  constructor(data: UserData) {
    super(data.id, data.createdAt ? new Date(data.createdAt) : undefined);
    this.name = data.name;
    this.email = data.email;
    this.passwordHash = data.passwordHash;
    this.avatar = data.avatar ?? null;
  }

  public toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      name: this.name,
      email: this.email,
      avatar: this.avatar,
    };
  }
}
