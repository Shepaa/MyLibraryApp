import type {
  Book,
  ApiError,
  ExternalBook,
  User,
  AuthResponse,
} from './types';

const API_BASE = (import.meta.env.VITE_API_BASE as string) ?? 'http://localhost:3000';
const TOKEN_KEY = 'mybooks.token';

export const tokenStore = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
  },
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = tokenStore.get();
  const headers: Record<string, string> = { ...((init?.headers as Record<string, string>) ?? {}) };
  
  if (token) headers.Authorization = `Bearer ${token}`;

  if (!headers['Content-Type'] && !(init?.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (!res.ok) {
    let body: ApiError = { message: res.statusText, status: res.status };
    try {
      body = (await res.json()) as ApiError;
    } catch {
      // ignore
    }
    if (res.status === 401) tokenStore.clear();
    throw new Error(body.message ?? 'Request failed');
  }

  if (res.status === 204) return undefined as unknown as T;
  return (await res.json()) as T;
}

export const api = {
  // Auth
  register: (data: { name: string; email: string; password: string }): Promise<AuthResponse> =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }): Promise<AuthResponse> =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  logout: (): Promise<void> => request<void>('/auth/logout', { method: 'POST' }),
  me: (): Promise<User> => request<User>('/auth/me'),

  // Books
  listBooks: (): Promise<Book[]> => {
    return request<Book[]>('/books');
  },
  searchExternal: (query: string): Promise<ExternalBook[]> => {
    return request<ExternalBook[]>(`/books/search?q=${encodeURIComponent(query)}`);
  },
  getBook: (id: string): Promise<Book> => request<Book>(`/books/${id}`),
  saveBook: (data: Omit<Book, 'id' | 'createdAt' | 'status'>): Promise<Book> =>
    request<Book>('/books', { method: 'POST', body: JSON.stringify(data) }),
  updateBookStatus: (id: string, status: Book['status']): Promise<Book> =>
    request<Book>(`/books/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteBook: (id: string): Promise<void> =>
    request<void>(`/books/${id}`, { method: 'DELETE' }),
};
