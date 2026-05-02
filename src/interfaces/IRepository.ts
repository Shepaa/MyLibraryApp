export interface IRepository<T, U = Partial<T>> {
  getAll(): T[];
  getById(id: string): T | undefined;
  create(entity: T): T;
  update(id: string, patch: U): T;
  delete(id: string): boolean;
}
