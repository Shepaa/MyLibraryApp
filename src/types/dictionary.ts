export interface Dictionary<T> {
  [id: string]: T;
}

export type EntityMap<T> = Record<string, T>;
