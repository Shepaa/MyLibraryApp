import { useEffect, useMemo, useState } from 'react';
import { api, BookInput } from '../api';
import type { Book } from '../types';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { BookForm } from './BookForm';
import { useToast } from '../toast/ToastContext';

type SortKey = 'none' | 'price_asc' | 'price_desc' | 'title' | 'stock';

interface Props {
  books: Book[];
  onChanged: () => Promise<void>;
}

export function BooksPage({ books, onChanged }: Props) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('none');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState<Book | null>(null);

  const filtered = useMemo(() => {
    const t = search.trim().toLowerCase();
    let out = books.filter(
      (b) =>
        !t || b.title.toLowerCase().includes(t) || b.author.toLowerCase().includes(t),
    );
    if (sort === 'price_asc') out = [...out].sort((a, b) => a.price - b.price);
    if (sort === 'price_desc') out = [...out].sort((a, b) => b.price - a.price);
    if (sort === 'title') out = [...out].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'stock') out = [...out].sort((a, b) => b.stock - a.stock);
    return out;
  }, [books, search, sort]);

  async function handleCreate(data: BookInput) {
    await api.createBook(data);
    toast.success(`Added "${data.title}"`);
    setCreating(false);
    await onChanged();
  }

  async function handleUpdate(data: BookInput) {
    if (!editing) return;
    await api.updateBook(editing.id, data);
    toast.success(`Updated "${data.title}"`);
    setEditing(null);
    await onChanged();
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api.deleteBook(deleting.id);
      toast.success(`Deleted "${deleting.title}"`);
      setDeleting(null);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Books</h2>
          <p className="muted">
            {filtered.length} of {books.length} books
          </p>
        </div>
        <button className="btn-primary" onClick={() => setCreating(true)}>
          + New book
        </button>
      </div>

      <div className="toolbar">
        <input
          className="search"
          placeholder="Search by title or author…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="none">Sort: default</option>
          <option value="title">Title (A→Z)</option>
          <option value="price_asc">Price (low→high)</option>
          <option value="price_desc">Price (high→low)</option>
          <option value="stock">Stock (high→low)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No books match your filter.</p>
        </div>
      ) : (
        <div className="grid">
          {filtered.map((b) => (
            <article className="book-card" key={b.id}>
              <div className="book-card-head">
                <h3>{b.title}</h3>
                <span className="badge badge-price">${b.price.toFixed(2)}</span>
              </div>
              <p className="muted">by {b.author}</p>
              <div className="book-card-meta">
                <span className={`pill ${b.stock === 0 ? 'pill-danger' : 'pill-ok'}`}>
                  {b.stock === 0 ? 'Out of stock' : `${b.stock} in stock`}
                </span>
              </div>
              <div className="book-card-actions">
                <button className="btn-ghost" onClick={() => setEditing(b)}>
                  Edit
                </button>
                <button className="btn-danger-ghost" onClick={() => setDeleting(b)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={creating} title="New book" onClose={() => setCreating(false)}>
        <BookForm
          onSubmit={handleCreate}
          onCancel={() => setCreating(false)}
          submitLabel="Create"
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={`Edit "${editing?.title ?? ''}"`}
        onClose={() => setEditing(null)}
      >
        <BookForm
          initial={editing}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(null)}
          submitLabel="Save changes"
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete book"
        message={`Are you sure you want to delete "${deleting?.title ?? ''}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
