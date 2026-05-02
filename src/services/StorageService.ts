export abstract class StorageService<T> {
  protected readonly resource: string;

  protected constructor(resource: string) {
    this.resource = resource;
  }

  public abstract save(items: T[]): Promise<void>;
  public abstract load(): Promise<T[]>;
}
