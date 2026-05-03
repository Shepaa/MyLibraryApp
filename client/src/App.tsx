import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { Book, TabKey, LibraryTab } from './types';
import { ToastProvider, useToast } from './toast/ToastContext';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { AuthPage } from './auth/AuthPage';
import { LibraryPage } from './components/LibraryPage';
import { SearchPage } from './components/SearchPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </ToastProvider>
  );
}

function Shell() {
  const toast = useToast();
  const auth = useAuth();
  const [tab, setTab] = useState<TabKey>('library');
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('all');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!auth.user) return;
    setLoading(true);
    setBootError(null);
    try {
      const data = await api.listBooks();
      setBooks(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load library';
      setBootError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast, auth.user]);

  useEffect(() => {
    if (auth.user) {
      void refresh();
    }
  }, [refresh, auth.user]);

  if (auth.loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Initializing...</p>
      </div>
    );
  }

  if (!auth.user) {
    return <AuthPage />;
  }

  const mainTabs: Array<{ key: TabKey; label: string; icon: string }> = [
    { key: 'library', label: 'My Library', icon: '📚' },
    { key: 'search', label: 'Search Books', icon: '🔍' },
  ];

  const libraryTabs: Array<{ key: LibraryTab; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'want_to_read', label: 'Want to Read' },
    { key: 'reading', label: 'Reading' },
    { key: 'read', label: 'Readed' },
    { key: 'favorite', label: 'Favorite' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">📖</span>
          <div>
            <strong>MyBooks</strong>
            <p className="muted">Personal Shelf</p>
          </div>
        </div>
        
        <div className="sidebar-section">
          <p className="sidebar-label">Main</p>
          <nav>
            {mainTabs.map((t) => (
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
        </div>

        {tab === 'library' && (
          <div className="sidebar-section">
            <p className="sidebar-label">Status Filters</p>
            <nav>
              {libraryTabs.map((t) => (
                <button
                  key={t.key}
                  className={`nav-item nav-item-sm ${libraryTab === t.key ? 'nav-active' : ''}`}
                  onClick={() => setLibraryTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
        )}

        <div className="sidebar-footer">
          <div className="user-mini-profile">
            <div className="avatar-sm">{auth.user.name[0]}</div>
            <div className="user-details">
              <strong>{auth.user.name}</strong>
              <button className="btn-link btn-xs" onClick={auth.logout}>Sign Out</button>
            </div>
          </div>
          <button className="btn-ghost btn-block" onClick={refresh} disabled={loading}>
            {loading ? 'Syncing...' : '↻ Sync Library'}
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

        {tab === 'library' && (
          <LibraryPage 
            books={books} 
            onChanged={refresh} 
            activeTab={libraryTab} 
          />
        )}
        {tab === 'search' && <SearchPage onBookSaved={refresh} />}
      </main>
    </div>
  );
}
