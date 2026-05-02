import { useState, FormEvent, useEffect } from 'react';
import type { Book } from '../types';
import type { BookInput } from '../api';

interface Props {
  initial?: Book | null;
  onSubmit: (data: BookInput) => Promise<void>;
  onCancel: () => void;
  submitLabel: string;
}

export function BookForm({ initial, onSubmit, onCancel, submitLabel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [author, setAuthor] = useState(initial?.author ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [stock, setStock] = useState(initial ? String(initial.stock) : '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTitle(initial?.title ?? '');
    setAuthor(initial?.author ?? '');
    setPrice(initial ? String(initial.price) : '');
    setStock(initial ? String(initial.stock) : '');
  }, [initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        author: author.trim(),
        price: Number(price),
        stock: Number(stock),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form-grid">
      <label>
        <span>Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label>
        <span>Author</span>
        <input value={author} onChange={(e) => setAuthor(e.target.value)} required />
      </label>
      <label>
        <span>Price</span>
        <input
          type="number"
          step="0.01"
          min={0}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </label>
      <label>
        <span>Stock</span>
        <input
          type="number"
          min={0}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          required
        />
      </label>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
