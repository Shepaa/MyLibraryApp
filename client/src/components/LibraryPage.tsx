import { useMemo } from 'react';
import { Book, BookStatus, LibraryTab } from '../types';
import { api } from '../api';
import { useToast } from '../toast/ToastContext';

export function LibraryPage({ 
  books, 
  onChanged, 
  activeTab 
}: { 
  books: Book[], 
  onChanged: () => void,
  activeTab: LibraryTab
}) {
  const toast = useToast();

  const handleStatusChange = async (id: string, status: BookStatus) => {
    try {
      await api.updateBookStatus(id, status);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this book from your library?')) return;
    try {
      await api.deleteBook(id);
      onChanged();
      toast.success('Book removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete book');
    }
  };

  const filteredBooks = useMemo(() => {
    if (activeTab === 'all') return books;
    return books.filter(b => b.status === activeTab);
  }, [books, activeTab]);

  const statusLabels: Record<BookStatus, string> = {
    want_to_read: 'Want to Read',
    reading: 'Reading',
    read: 'Read',
    favorite: 'Favorite',
  };

  const pageTitles: Record<LibraryTab, string> = {
    all: 'All My Books',
    want_to_read: 'Want to Read',
    reading: 'Currently Reading',
    read: 'Readed Books',
    favorite: 'Favorite Collection',
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>{pageTitles[activeTab]} ({filteredBooks.length})</h1>
      </header>

      <div className="book-grid">
        {filteredBooks.map((book) => (
          <div key={book.id} className="book-card">
            <div className="book-thumbnail">
              {book.thumbnail ? (
                <img src={book.thumbnail} alt={book.title} />
              ) : (
                <div className="no-image">No Image</div>
              )}
            </div>
            <div className="book-info">
              <h3>{book.title}</h3>
              <p className="authors">{book.authors}</p>
              
              <div className="book-actions">
                <select 
                  className="input input-sm"
                  value={book.status}
                  onChange={(e) => handleStatusChange(book.id, e.target.value as BookStatus)}
                >
                  {Object.entries(statusLabels).map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
                
                <button 
                  className="btn btn-ghost btn-sm btn-danger"
                  onClick={() => handleDelete(book.id)}
                  title="Remove"
                >
                  🗑
                </button>
              </div>
            </div>
          </div>
        ))}
        {filteredBooks.length === 0 && (
          <div className="empty-state">
            <p>
              {activeTab === 'all' 
                ? 'Your bookshelf is empty. Go to Search to add some books!' 
                : `No books in "${statusLabels[activeTab as BookStatus]}" yet.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
