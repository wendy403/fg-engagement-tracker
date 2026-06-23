import { useState, useEffect } from 'react';
import { Search, ExternalLink, FileText, Presentation, Table, File } from 'lucide-react';
import { searchDriveFiles, getRecentDriveFiles, mimeTypeLabel } from '../lib/driveApi';

const MIME_ICONS = {
  Doc: FileText,
  Slides: Presentation,
  Sheet: Table,
  PDF: FileText,
  File: File,
};

function FileCard({ file }) {
  const label = mimeTypeLabel(file.mimeType);
  const Icon = MIME_ICONS[label] || File;
  return (
    <a className="drive-card" href={file.webViewLink} target="_blank" rel="noreferrer">
      <Icon size={20} className="drive-icon" />
      <div className="drive-info">
        <div className="drive-name">{file.name}</div>
        <div className="drive-meta">{label} · {new Date(file.modifiedTime).toLocaleDateString()}</div>
      </div>
      <ExternalLink size={14} className="drive-ext" />
    </a>
  );
}

export default function DriveView({ signedIn }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    if (signedIn) {
      getRecentDriveFiles().then(setRecent).catch(() => {});
    }
  }, [signedIn]);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim() || !signedIn) return;
    setLoading(true);
    try {
      const files = await searchDriveFiles(query);
      setResults(files);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="view">
      <div className="view-header">
        <h1>Google Drive Files</h1>
      </div>

      {!signedIn && (
        <div className="auth-notice">Sign in with Google to search Drive files.</div>
      )}

      <form className="drive-search" onSubmit={handleSearch}>
        <input
          className="search"
          placeholder="Search Drive by client name, document title..."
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
          <h2>Search Results</h2>
          <div className="drive-list">
            {results.map(f => <FileCard key={f.id} file={f} />)}
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="drive-section">
          <h2>Recent Files</h2>
          <div className="drive-list">
            {recent.map(f => <FileCard key={f.id} file={f} />)}
          </div>
        </div>
      )}
    </div>
  );
}
