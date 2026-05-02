import { useMemo, useState, FormEvent } from 'react';
import type { Book, Order, OrderStatus, User } from '../types';
import { api } from '../api';
import { Modal } from './Modal';
import { PayDialog } from './PayDialog';
import { useToast } from '../toast/ToastContext';

interface Props {
  orders: Order[];
  users: User[];
  books: Book[];
  onChanged: () => Promise<void>;
}

interface DraftItem {
  bookId: string;
  quantity: number;
}

export function OrdersPage({ orders, users, books, onChanged }: Props) {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<Order | null>(null);
  const [viewing, setViewing] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (userFilter !== 'all' && o.userId !== userFilter) return false;
      return true;
    });
  }, [orders, statusFilter, userFilter]);

  const userById = useMemo(() => {
    const map: Record<string, User> = {};
    users.forEach((u) => (map[u.id] = u));
    return map;
  }, [users]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Orders</h2>
          <p className="muted">
            {filtered.length} of {orders.length} orders
          </p>
        </div>
        <button className="btn-primary" onClick={() => setCreating(true)}>
          + New order
        </button>
      </div>

      <div className="toolbar">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
          <option value="all">All users</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No orders match your filter.</p>
        </div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>User</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="mono">#{o.id.slice(0, 8)}</td>
                <td>{userById[o.userId]?.name ?? <em className="muted">unknown</em>}</td>
                <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                <td>${o.total.toFixed(2)}</td>
                <td>
                  <span className={`status status-${o.status}`}>{o.status}</span>
                </td>
                <td className="muted">{new Date(o.createdAt).toLocaleDateString()}</td>
                <td className="row-actions">
                  <button className="btn-ghost" onClick={() => setViewing(o)}>
                    View
                  </button>
                  {o.status === 'pending' && (
                    <button className="btn-primary" onClick={() => setPaying(o)}>
                      Pay
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <CreateOrderModal
        open={creating}
        users={users}
        books={books}
        onClose={() => setCreating(false)}
        onCreated={async () => {
          setCreating(false);
          await onChanged();
          toast.success('Order created');
        }}
      />

      <PayDialog
        open={Boolean(paying)}
        order={paying}
        onClose={() => setPaying(null)}
        onPaid={async () => {
          await onChanged();
        }}
      />

      <Modal
        open={Boolean(viewing)}
        title={viewing ? `Order #${viewing.id.slice(0, 8)}` : ''}
        onClose={() => setViewing(null)}
      >
        {viewing && (
          <div className="order-detail">
            <div className="kv">
              <span>Status</span>
              <span className={`status status-${viewing.status}`}>{viewing.status}</span>
            </div>
            <div className="kv">
              <span>User</span>
              <span>{userById[viewing.userId]?.name ?? viewing.userId}</span>
            </div>
            <div className="kv">
              <span>Created</span>
              <span>{new Date(viewing.createdAt).toLocaleString()}</span>
            </div>
            {viewing.paymentMethod && (
              <div className="kv">
                <span>Paid via</span>
                <span>{viewing.paymentMethod}</span>
              </div>
            )}
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {viewing.items.map((it) => (
                  <tr key={it.bookId}>
                    <td>{it.title}</td>
                    <td>{it.quantity}</td>
                    <td>${it.price.toFixed(2)}</td>
                    <td>${(it.price * it.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>
                    <strong>Total</strong>
                  </td>
                  <td>
                    <strong>${viewing.total.toFixed(2)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}

interface CreateOrderModalProps {
  open: boolean;
  users: User[];
  books: Book[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}

function CreateOrderModal({
  open,
  users,
  books,
  onClose,
  onCreated,
}: CreateOrderModalProps) {
  const [userId, setUserId] = useState('');
  const [items, setItems] = useState<DraftItem[]>([{ bookId: '', quantity: 1 }]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(i: number, patch: Partial<DraftItem>) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }

  function addRow() {
    setItems((prev) => [...prev, { bookId: '', quantity: 1 }]);
  }

  function removeRow(i: number) {
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  }

  const total = useMemo(() => {
    return items.reduce((sum, it) => {
      const book = books.find((b) => b.id === it.bookId);
      return sum + (book ? book.price * it.quantity : 0);
    }, 0);
  }, [items, books]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const cleaned = items.filter((it) => it.bookId && it.quantity > 0);
      if (!userId) throw new Error('Pick a user');
      if (cleaned.length === 0) throw new Error('Add at least one book');
      await api.createOrder({ userId, items: cleaned });
      setUserId('');
      setItems([{ bookId: '', quantity: 1 }]);
      await onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} title="New order" onClose={onClose} width={560}>
      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          <span>Customer</span>
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
          >
            <option value="">Select user…</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </label>

        <div className="line-items">
          {items.map((item, i) => (
            <div className="line-item" key={i}>
              <select
                value={item.bookId}
                onChange={(e) => update(i, { bookId: e.target.value })}
                required
              >
                <option value="">Select book…</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id} disabled={b.stock === 0}>
                    {b.title} — ${b.price.toFixed(2)} (stock: {b.stock})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={item.quantity}
                onChange={(e) => update(i, { quantity: Number(e.target.value) })}
              />
              {items.length > 1 && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => removeRow(i)}
                  aria-label="Remove"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={addRow}>
            + Add line
          </button>
        </div>

        <div className="pay-summary">
          <span>Estimated total</span>
          <strong>${total.toFixed(2)}</strong>
        </div>

        {users.length === 0 && (
          <p className="muted">Create a user first.</p>
        )}
        {error && <p className="error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create order'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
