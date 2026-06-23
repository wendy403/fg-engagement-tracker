import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ProposalsView from './components/ProposalsView';
import EngagementsView from './components/EngagementsView';
import FollowUpsView from './components/FollowUpsView';
import DriveView from './components/DriveView';
import EmailView from './components/EmailView';
import { loadGapi, loadGis, signIn, signOut } from './lib/googleAuth';
import { getProposals, getEngagements, getFollowUps, initSheetHeaders } from './lib/sheetsApi';
import './App.css';

const LS = {
  get: (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};

export default function App() {
  const [view, setView] = useState('proposals');
  const [signedIn, setSignedIn] = useState(false);
  const [proposals, setProposals] = useState(() => LS.get('fg_proposals', []));
  const [engagements, setEngagements] = useState(() => LS.get('fg_engagements', []));
  const [followUps, setFollowUps] = useState(() => LS.get('fg_followups', []));
  const [loading, setLoading] = useState(false);

  useEffect(() => { LS.set('fg_proposals', proposals); }, [proposals]);
  useEffect(() => { LS.set('fg_engagements', engagements); }, [engagements]);
  useEffect(() => { LS.set('fg_followups', followUps); }, [followUps]);

  useEffect(() => {
    Promise.all([loadGapi(), loadGis()]).catch(console.error);
  }, []);

  async function handleSignIn() {
    try {
      await signIn();
      setSignedIn(true);
      setLoading(true);
      await initSheetHeaders();
      const [p, e, f] = await Promise.all([getProposals(), getEngagements(), getFollowUps()]);
      if (p.length) setProposals(p);
      if (e.length) setEngagements(e);
      if (f.length) setFollowUps(f);
    } catch (err) {
      console.error('Sign in / sync failed', err);
    } finally {
      setLoading(false);
    }
  }

  function handleSignOut() {
    signOut();
    setSignedIn(false);
  }

  return (
    <div className="app">
      <Sidebar
        view={view}
        setView={setView}
        signedIn={signedIn}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
      <main className="main">
        {loading && <div className="sync-banner">Syncing from Google Sheets...</div>}
        {view === 'proposals' && (
          <ProposalsView proposals={proposals} setProposals={setProposals} signedIn={signedIn} />
        )}
        {view === 'engagements' && (
          <EngagementsView engagements={engagements} setEngagements={setEngagements} signedIn={signedIn} />
        )}
        {view === 'followups' && (
          <FollowUpsView
            followUps={followUps} setFollowUps={setFollowUps}
            proposals={proposals} engagements={engagements}
            signedIn={signedIn}
          />
        )}
        {view === 'drive' && <DriveView signedIn={signedIn} />}
        {view === 'email' && <EmailView signedIn={signedIn} />}
      </main>
    </div>
  );
}
