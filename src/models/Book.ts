import { BaseEntity } from './BaseEntity';

export type BookStatus = 'want_to_read' | 'reading' | 'read' | 'favorite';

export interface BookData {
  id?: string;
  externalId?: string;
  createdAt?: string | Date;
  title: string;
  authors?: string; // Строка (может быть JSON-массивом)
  description?: string;
  thumbnail?: string;
  status?: BookStatus;
}

export class Book extends BaseEntity {
  public externalId?: string;
  public title: string;
  public authors?: string;
  public description?: string;
  public thumbnail?: string;
  public status: BookStatus;

  constructor(data: BookData) {
    super(data.id, data.createdAt ? new Date(data.createdAt) : undefined);
    this.externalId = data.externalId;
    this.title = data.title;
    this.authors = data.authors;
    this.description = data.description;
    this.thumbnail = data.thumbnail;
    this.status = data.status || 'want_to_read';
  }

  public toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      externalId: this.externalId,
      createdAt: this.createdAt.toISOString(),
      title: this.title,
      authors: this.authors,
      description: this.description,
      thumbnail: this.thumbnail,
      status: this.status,
    };
  }

  public static fromJSON(raw: BookData): Book {
    return new Book(raw);
  }
}
