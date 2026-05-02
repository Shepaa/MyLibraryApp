import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { Book, Order, TabKey, User } from './types';
import { ToastProvider, useToast } from './toast/ToastContext';
import { Dashboard } from './components/Dashboard';
import { BooksPage } from './components/BooksPage';
import { UsersPage } from './components/UsersPage';
import { OrdersPage } from './components/OrdersPage';

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}

function Shell() {
  const toast = useToast();
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [books, setBooks] = useState<Book[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setBootError(null);
    try {
      const [b, u, o] = await Promise.all([
        api.listBooks(),
        api.listUsers(),
        api.listOrders(),
      ]);
      setBooks(b);
      setUsers(u);
      setOrders(o);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load data';
      setBootError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const tabs: Array<{ key: TabKey; label: string; icon: string }> = [
    { key: 'dashboard', label: 'Dashboard', icon: '◧' },
    { key: 'books', label: 'Books', icon: '📚' },
    { key: 'users', label: 'Users', icon: '👤' },
    { key: 'orders', label: 'Orders', icon: '🧾' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">📖</span>
          <div>
            <strong>BookStore</strong>
            <p className="muted">Management</p>
          </div>
        </div>
        <nav>
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`nav-item ${tab === t.key ? 'nav-active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              <span className="nav-icon">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="btn-ghost" onClick={refresh} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh data'}
          </button>
        </div>
      </aside>

      <main className="main">
        {bootError && (
          <div className="banner banner-error">
            <strong>Could not reach API:</strong> {bootError}
            <button className="btn-ghost" onClick={refresh}>
              Retry
            </button>
          </div>
        )}

        {tab === 'dashboard' && (
          <Dashboard books={books} users={users} orders={orders} />
        )}
        {tab === 'books' && <BooksPage books={books} onChanged={refresh} />}
        {tab === 'users' && <UsersPage users={users} onChanged={refresh} />}
        {tab === 'orders' && (
          <OrdersPage
            orders={orders}
            users={users}
            books={books}
            onChanged={refresh}
          />
        )}
      </main>
    </div>
  );
}
