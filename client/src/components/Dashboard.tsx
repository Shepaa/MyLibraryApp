import { useMemo } from 'react';
import type { Book, Order, User } from '../types';

interface Props {
  books: Book[];
  users: User[];
  orders: Order[];
}

export function Dashboard({ books, users, orders }: Props) {
  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.status === 'paid');
    const pending = orders.filter((o) => o.status === 'pending');
    const revenue = paid.reduce((sum, o) => sum + o.total, 0);
    const inventoryValue = books.reduce((sum, b) => sum + b.price * b.stock, 0);
    const lowStock = books.filter((b) => b.stock > 0 && b.stock < 5).length;
    const outOfStock = books.filter((b) => b.stock === 0).length;
    return { paid, pending, revenue, inventoryValue, lowStock, outOfStock };
  }, [books, orders]);

  const topBooks = useMemo(() => {
    const counter: Record<string, { title: string; qty: number; revenue: number }> = {};
    orders.forEach((o) => {
      o.items.forEach((it) => {
        if (!counter[it.bookId]) {
          counter[it.bookId] = { title: it.title, qty: 0, revenue: 0 };
        }
        counter[it.bookId].qty += it.quantity;
        counter[it.bookId].revenue += it.price * it.quantity;
      });
    });
    return Object.entries(counter)
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [orders]);

  const recent = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, 5),
    [orders],
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p className="muted">Overview of your store</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Books" value={books.length} hint={`${stats.outOfStock} out of stock`} />
        <StatCard label="Users" value={users.length} hint="Registered customers" />
        <StatCard
          label="Orders"
          value={orders.length}
          hint={`${stats.pending.length} pending · ${stats.paid.length} paid`}
        />
        <StatCard
          label="Revenue"
          value={`$${stats.revenue.toFixed(2)}`}
          hint="Paid orders only"
          accent
        />
        <StatCard
          label="Inventory value"
          value={`$${stats.inventoryValue.toFixed(2)}`}
          hint="Sum of price × stock"
        />
        <StatCard
          label="Low stock"
          value={stats.lowStock}
          hint="Books with < 5 in stock"
          warning={stats.lowStock > 0}
        />
      </div>

      <div className="dashboard-row">
        <section className="card-block">
          <h3>Top sellers</h3>
          {topBooks.length === 0 ? (
            <p className="muted">No sales yet.</p>
          ) : (
            <ul className="leaderboard">
              {topBooks.map((b, i) => (
                <li key={b.id}>
                  <span className="rank">#{i + 1}</span>
                  <span className="title">{b.title}</span>
                  <span className="muted">{b.qty} sold</span>
                  <span className="amount">${b.revenue.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-block">
          <h3>Recent orders</h3>
          {recent.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <ul className="leaderboard">
              {recent.map((o) => (
                <li key={o.id}>
                  <span className="mono">#{o.id.slice(0, 8)}</span>
                  <span className={`status status-${o.status}`}>{o.status}</span>
                  <span className="muted">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </span>
                  <span className="amount">${o.total.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
  warning?: boolean;
}

function StatCard({ label, value, hint, accent, warning }: StatCardProps) {
  const cls = ['stat-card'];
  if (accent) cls.push('stat-accent');
  if (warning) cls.push('stat-warning');
  return (
    <div className={cls.join(' ')}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}
