import { FileText, Briefcase, Bell, Mail, HardDrive, LogOut, LogIn } from 'lucide-react';

const NAV = [
  { id: 'proposals', label: 'Proposals', icon: FileText },
  { id: 'engagements', label: 'Engagements', icon: Briefcase },
  { id: 'followups', label: 'Follow-Ups', icon: Bell },
  { id: 'drive', label: 'Drive Files', icon: HardDrive },
  { id: 'email', label: 'Email / Otter', icon: Mail },
];

export default function Sidebar({ view, setView, signedIn, onSignIn, onSignOut }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-fg">FG</span>
        <span className="logo-label">Engagement Tracker</span>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${view === id ? 'active' : ''}`}
            onClick={() => setView(id)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        {signedIn ? (
          <button className="auth-btn signout" onClick={onSignOut}>
            <LogOut size={16} /> Sign Out
          </button>
        ) : (
          <button className="auth-btn signin" onClick={onSignIn}>
            <LogIn size={16} /> Sign in with Google
          </button>
        )}
      </div>
    </aside>
  );
}
