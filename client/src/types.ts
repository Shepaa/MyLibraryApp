export interface Book {
  id: string;
  createdAt: string;
  title: string;
  author: string;
  price: number;
  stock: number;
}

export interface User {
  id: string;
  createdAt: string;
  name: string;
  email: string;
}

export interface OrderItem {
  bookId: string;
  title: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export interface Order {
  id: string;
  createdAt: string;
  userId: string;
  items: OrderItem[];
  status: OrderStatus;
  paymentMethod: string | null;
  total: number;
}

export interface PaymentResult {
  success: boolean;
  method: string;
  amount: number;
  message: string;
  reference: string;
}

export interface ApiError {
  message: string;
  status: number;
}

export type TabKey = 'dashboard' | 'books' | 'users' | 'orders';
