import React, { useState } from 'react';
import { api } from '../api';
import { ExternalBook } from '../types';
import { useToast } from '../toast/ToastContext';

export function SearchPage({ onBookSaved }: { onBookSaved: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ExternalBook[]>([]);
  const [searching, setSearching] = useState(false);
  const toast = useToast();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const data = await api.searchExternal(query);
      setResults(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleSave = async (book: ExternalBook) => {
    try {
      await api.saveBook({
        externalId: book.externalId,
        title: book.title,
        authors: book.authors,
        description: book.description,
        thumbnail: book.thumbnail,
      });
      toast.success(`"${book.title}" added to your bookshelf`);
      onBookSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save book');
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>Search Books</h1>
        <form className="search-form" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search by title, author..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input"
          />
          <button type="submit" className="btn btn-primary" disabled={searching}>
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>
      </header>

      <div className="book-grid">
        {results.map((book) => (
          <div key={book.externalId} className="book-card">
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
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleSave(book)}
              >
                + Add to Library
              </button>
            </div>
          </div>
        ))}
        {!searching && results.length === 0 && query && (
          <p className="muted">No books found for "{query}"</p>
        )}
      </div>
    </div>
  );
}
