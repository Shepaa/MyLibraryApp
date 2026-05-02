import { User, UserData } from '../models/User';
import { IRepository } from '../interfaces/IRepository';
import { FileStorageService } from './FileStorageService';
import { Dictionary } from '../types/dictionary';
import { ConflictError, NotFoundError, ValidationError } from '../utils/AppError';

export type UserUpdate = Partial<Omit<UserData, 'id' | 'createdAt'>>;

export class UserService implements IRepository<User, UserUpdate> {
  private users: Dictionary<User> = {};
  private readonly storage: FileStorageService<UserData>;
  private loaded: boolean = false;

  constructor(storage?: FileStorageService<UserData>) {
    this.storage = storage ?? new FileStorageService<UserData>('users');
  }

  public async init(): Promise<void> {
    if (this.loaded) return;
    const raw = await this.storage.load();
    this.users = {};
    raw.forEach((data) => {
      const user = User.fromJSON(data);
      this.users[user.id] = user;
    });
    this.loaded = true;
  }

  public getAll(): User[] {
    return Object.values(this.users);
  }

  public getById(id: string): User | undefined {
    return this.users[id];
  }

  public findByEmail(email: string): User | undefined {
    const normalized = email.toLowerCase();
    return this.getAll().find((u) => u.email.toLowerCase() === normalized);
  }

  public create(user: User): User {
    if (this.users[user.id]) {
      throw new ConflictError(`User with id ${user.id} already exists`);
    }
    if (this.findByEmail(user.email)) {
      throw new ConflictError(`User with email ${user.email} already exists`);
    }
    this.users[user.id] = user;
    void this.persist();
    return user;
  }

  public update(id: string, patch: UserUpdate): User {
    const user = this.users[id];
    if (!user) throw new NotFoundError(`User ${id} not found`);
    if (patch.name !== undefined) user.name = patch.name;
    if (patch.email !== undefined) {
      const conflict = this.findByEmail(patch.email);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`Email ${patch.email} is already taken`);
      }
      user.email = patch.email;
    }
    if (patch.password !== undefined) {
      if (patch.password.length < 4) {
        throw new ValidationError('Password too short');
      }
    }
    void this.persist();
    return user;
  }

  public delete(id: string): boolean {
    if (!this.users[id]) return false;
    delete this.users[id];
    void this.persist();
    return true;
  }

  public async persist(): Promise<void> {
    const data = this.getAll().map((u) => u.toJSON() as unknown as UserData);
    await this.storage.save(data);
  }
}
