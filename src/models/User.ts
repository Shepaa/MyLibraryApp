import { BaseEntity } from './BaseEntity';

export interface UserData {
  id?: string;
  createdAt?: string | Date;
  name: string;
  email: string;
  password: string;
}

export class User extends BaseEntity {
  public name: string;
  public email: string;
  private password: string;

  constructor(data: UserData) {
    super(data.id, data.createdAt ? new Date(data.createdAt) : undefined);
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
  }

  public verifyPassword(candidate: string): boolean {
    return this.password === candidate;
  }

  public changePassword(oldPwd: string, newPwd: string): void {
    if (!this.verifyPassword(oldPwd)) throw new Error('Wrong password');
    if (newPwd.length < 4) throw new Error('Password too short');
    this.password = newPwd;
  }

  public toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      name: this.name,
      email: this.email,
      password: this.password,
    };
  }

  public toPublicJSON(): Record<string, unknown> {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      name: this.name,
      email: this.email,
    };
  }

  public static fromJSON(raw: UserData): User {
    return new User(raw);
  }
}
