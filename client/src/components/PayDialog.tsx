import { useState, FormEvent } from 'react';
import { Modal } from './Modal';
import { api, PaymentInput } from '../api';
import type { Order } from '../types';
import { useToast } from '../toast/ToastContext';

interface Props {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onPaid: () => void;
}

export function PayDialog({ open, order, onClose, onPaid }: Props) {
  const toast = useToast();
  const [method, setMethod] = useState<'card' | 'cash'>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [tendered, setTendered] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!order) return;
    setError(null);
    setSubmitting(true);
    try {
      const payload: PaymentInput =
        method === 'card'
          ? { method: 'card', cardNumber, cardHolder }
          : { method: 'cash', tendered: Number(tendered) };
      const { payment } = await api.payOrder(order.id, payload);
      toast.success(`Paid (${payment.method}): ref ${payment.reference}`);
      onPaid();
      onClose();
      setCardNumber('');
      setCardHolder('');
      setTendered('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (!order) return null;

  return (
    <Modal open={open} title={`Pay order #${order.id.slice(0, 8)}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="form-grid">
        <div className="pay-summary">
          <span>Total due</span>
          <strong>${order.total.toFixed(2)}</strong>
        </div>

        <div className="method-toggle">
          <button
            type="button"
            className={method === 'card' ? 'tab-on' : 'tab-off'}
            onClick={() => setMethod('card')}
          >
            Card
          </button>
          <button
            type="button"
            className={method === 'cash' ? 'tab-on' : 'tab-off'}
            onClick={() => setMethod('cash')}
          >
            Cash
          </button>
        </div>

        {method === 'card' ? (
          <>
            <label>
              <span>Card number</span>
              <input
                placeholder="4242 4242 4242 4242"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                required
              />
            </label>
            <label>
              <span>Card holder</span>
              <input
                placeholder="JANE DOE"
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                required
              />
            </label>
          </>
        ) : (
          <label>
            <span>Cash tendered</span>
            <input
              type="number"
              step="0.01"
              min={order.total}
              placeholder={order.total.toFixed(2)}
              value={tendered}
              onChange={(e) => setTendered(e.target.value)}
              required
            />
          </label>
        )}

        {error && <p className="error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Processing…' : 'Pay'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
