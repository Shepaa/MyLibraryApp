export type BookStatus = 'want_to_read' | 'reading' | 'read' | 'favorite';

export interface Book {
  id: string;
  externalId?: string;
  createdAt: string;
  title: string;
  authors?: string;
  description?: string;
  thumbnail?: string;
  status: BookStatus;
}

export interface User {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  avatar: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
  expiresAt: string;
}

export interface ExternalBook {
  externalId: string;
  title: string;
  authors: string;
  description: string;
  thumbnail: string;
}

export interface ApiError {
  message: string;
  status: number;
}

export type TabKey = 'library' | 'search' | 'profile';
export type LibraryTab = BookStatus | 'all';
