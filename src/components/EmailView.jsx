import { useState, useEffect } from 'react';
import { Search, Mail, ExternalLink, Mic } from 'lucide-react';
import { searchGmailThreads, getOtterEmails } from '../lib/gmailApi';

function ThreadCard({ thread }) {
  return (
    <a className="thread-card" href={thread.link} target="_blank" rel="noreferrer">
      <div className="thread-subject">{thread.subject || '(no subject)'}</div>
      <div className="thread-meta">
        <span>{thread.from}</span>
        <span>{new Date(thread.date).toLocaleDateString()}</span>
        <span>{thread.messageCount} message{thread.messageCount > 1 ? 's' : ''}</span>
        <ExternalLink size={12} />
      </div>
    </a>
  );
}

export default function EmailView({ signedIn }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [otterEmails, setOtterEmails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingOtter, setLoadingOtter] = useState(false);

  useEffect(() => {
    if (signedIn) {
      setLoadingOtter(true);
      getOtterEmails().then(setOtterEmails).catch(() => {}).finally(() => setLoadingOtter(false));
    }
  }, [signedIn]);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim() || !signedIn) return;
    setLoading(true);
    try {
      const threads = await searchGmailThreads(query);
      setResults(threads);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="view">
      <div className="view-header">
        <h1>Email & Otter Transcripts</h1>
      </div>

      {!signedIn && (
        <div className="auth-notice">Sign in with Google to access Gmail and Otter transcripts.</div>
      )}

      <form className="drive-search" onSubmit={handleSearch}>
        <input
          className="search"
          placeholder="Search Gmail by client name, keyword..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          disabled={!signedIn}
        />
        <button className="btn-primary" type="submit" disabled={!signedIn || loading}>
          <Search size={16} /> {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {results.length > 0 && (
        <div className="drive-section">
          <h2><Mail size={16} /> Email Results</h2>
          <div className="drive-list">
            {results.map(t => <ThreadCard key={t.id} thread={t} />)}
          </div>
        </div>
      )}

      <div className="drive-section">
        <h2><Mic size={16} /> Otter Transcripts</h2>
        <p className="section-hint">
          Otter emails transcripts from <strong>no-reply@otter.ai</strong>. They appear below automatically.
        </p>
        {loadingOtter && <div className="loading">Loading Otter emails...</div>}
        {!loadingOtter && otterEmails.length === 0 && signedIn && (
          <div className="empty">No Otter transcript emails found. Make sure Otter is set to email transcripts to this Gmail account.</div>
        )}
        <div className="drive-list">
          {otterEmails.map(t => <ThreadCard key={t.id} thread={t} />)}
        </div>
      </div>
    </div>
  );
}
