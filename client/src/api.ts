import type { Book, User, Order, ApiError, PaymentResult } from './types';

const API_BASE = (import.meta.env.VITE_API_BASE as string) ?? 'http://localhost:3000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let body: ApiError = { message: res.statusText, status: res.status };
    try {
      body = (await res.json()) as ApiError;
    } catch {
      // ignore
    }
    throw new Error(body.message ?? 'Request failed');
  }

  if (res.status === 204) return undefined as unknown as T;
  return (await res.json()) as T;
}

export interface BookInput {
  title: string;
  author: string;
  price: number;
  stock: number;
}

export interface UserInput {
  name: string;
  email: string;
  password: string;
}

export interface CardPaymentInput {
  method: 'card';
  cardNumber: string;
  cardHolder: string;
}

export interface CashPaymentInput {
  method: 'cash';
  tendered: number;
}

export type PaymentInput = CardPaymentInput | CashPaymentInput;

export const api = {
  // Books
  listBooks: (params?: { q?: string; sort?: string }): Promise<Book[]> => {
    const search = new URLSearchParams();
    if (params?.q) search.set('q', params.q);
    if (params?.sort) search.set('sort', params.sort);
    const qs = search.toString();
    return request<Book[]>(`/books${qs ? `?${qs}` : ''}`);
  },
  getBook: (id: string): Promise<Book> => request<Book>(`/books/${id}`),
  createBook: (data: BookInput): Promise<Book> =>
    request<Book>('/books', { method: 'POST', body: JSON.stringify(data) }),
  updateBook: (id: string, data: Partial<BookInput>): Promise<Book> =>
    request<Book>(`/books/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBook: (id: string): Promise<void> =>
    request<void>(`/books/${id}`, { method: 'DELETE' }),

  // Users
  listUsers: (): Promise<User[]> => request<User[]>('/users'),
  getUser: (id: string): Promise<User> => request<User>(`/users/${id}`),
  createUser: (data: UserInput): Promise<User> =>
    request<User>('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: Partial<UserInput>): Promise<User> =>
    request<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id: string): Promise<void> =>
    request<void>(`/users/${id}`, { method: 'DELETE' }),

  // Orders
  listOrders: (userId?: string): Promise<Order[]> => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return request<Order[]>(`/orders${qs}`);
  },
  getOrder: (id: string): Promise<Order> => request<Order>(`/orders/${id}`),
  createOrder: (data: {
    userId: string;
    items: Array<{ bookId: string; quantity: number }>;
  }): Promise<Order> =>
    request<Order>('/orders', { method: 'POST', body: JSON.stringify(data) }),
  payOrder: (
    id: string,
    payload: PaymentInput,
  ): Promise<{ order: Order; payment: PaymentResult }> =>
    request<{ order: Order; payment: PaymentResult }>(`/orders/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
