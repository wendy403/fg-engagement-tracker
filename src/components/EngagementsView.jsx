import { useState } from 'react';
import { Plus, ExternalLink } from 'lucide-react';
import { addEngagement, updateEngagement } from '../lib/sheetsApi';

const STAGES = ['Kickoff', 'Active', 'Delivery', 'Review', 'Renewal', 'Completed', 'Paused'];

const STAGE_COLORS = {
  'Kickoff': '#3b82f6',
  'Active': '#10b981',
  'Delivery': '#f59e0b',
  'Review': '#8b5cf6',
  'Renewal': '#06b6d4',
  'Completed': '#6b7280',
  'Paused': '#9ca3af',
};

function newId() {
  return `E-${Date.now()}`;
}

function EngagementModal({ engagement, onSave, onClose }) {
  const [form, setForm] = useState(engagement || {
    id: newId(), client: '', contact: '', email: '', stage: 'Active',
    startDate: '', renewalDate: '', value: '', driveFolder: '',
    otterLink: '', lastActivity: '', nextStep: '', notes: '', owner: '', tags: '',
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{engagement ? 'Edit Engagement' : 'New Engagement'}</h2>
        <div className="form-grid">
          <label>Client *<input value={form.client} onChange={e => set('client', e.target.value)} /></label>
          <label>Contact<input value={form.contact} onChange={e => set('contact', e.target.value)} /></label>
          <label>Email<input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></label>
          <label>Stage
            <select value={form.stage} onChange={e => set('stage', e.target.value)}>
              {STAGES.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Value ($)<input value={form.value} onChange={e => set('value', e.target.value)} /></label>
          <label>Start Date<input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} /></label>
          <label>Renewal Date<input type="date" value={form.renewalDate} onChange={e => set('renewalDate', e.target.value)} /></label>
          <label>Owner<input value={form.owner} onChange={e => set('owner', e.target.value)} /></label>
          <label>Drive Folder URL<input value={form.driveFolder} onChange={e => set('driveFolder', e.target.value)} placeholder="https://drive.google.com/..." /></label>
          <label>Otter Link<input value={form.otterLink} onChange={e => set('otterLink', e.target.value)} placeholder="https://otter.ai/..." /></label>
          <label>Last Activity<input type="date" value={form.lastActivity} onChange={e => set('lastActivity', e.target.value)} /></label>
          <label>Next Step<input value={form.nextStep} onChange={e => set('nextStep', e.target.value)} /></label>
          <label className="span-2">Notes<textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} /></label>
          <label>Tags (comma-separated)<input value={form.tags} onChange={e => set('tags', e.target.value)} /></label>
        </div>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => { if (form.client) onSave(form); }}>Save</button>
        </div>
      </div>
    </div>
  );
}

export default function EngagementsView({ engagements, setEngagements, signedIn }) {
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [saving, setSaving] = useState(false);

  const filtered = engagements.filter(e => {
    const matchText = !filter || [e.client, e.contact, e.owner].join(' ').toLowerCase().includes(filter.toLowerCase());
    const matchStage = stageFilter === 'All' || e.stage === stageFilter;
    return matchText && matchStage;
  });

  async function handleSave(form) {
    setSaving(true);
    const existing = engagements.findIndex(e => e.id === form.id);
    if (existing === -1) {
      if (signedIn) await addEngagement(form);
      setEngagements(prev => [...prev, form]);
    } else {
      if (signedIn) await updateEngagement(form, existing);
      setEngagements(prev => prev.map((e, i) => i === existing ? form : e));
    }
    setSaving(false);
    setModal(null);
  }

  const activeCount = filtered.filter(e => ['Kickoff','Active','Delivery','Review'].includes(e.stage)).length;
  const totalValue = filtered.reduce((s, e) => s + (parseFloat(e.value) || 0), 0);

  // Renewals coming up in 60 days
  const soon = filtered.filter(e => {
    if (!e.renewalDate) return false;
    const days = (new Date(e.renewalDate) - new Date()) / 86400000;
    return days >= 0 && days <= 60;
  });

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>Engagements</h1>
          <div className="stats-row">
            <span className="stat">{activeCount} active</span>
            <span className="stat">${totalValue.toLocaleString()} total value</span>
            {soon.length > 0 && <span className="stat renewal">{soon.length} renewal{soon.length > 1 ? 's' : ''} in 60 days</span>}
          </div>
        </div>
        <button className="btn-primary" onClick={() => setModal('new')}>
          <Plus size={16} /> New Engagement
        </button>
      </div>

      {soon.length > 0 && (
        <div className="alert-banner">
          Renewals coming up: {soon.map(e => `${e.client} (${e.renewalDate})`).join(', ')}
        </div>
      )}

      <div className="filters">
        <input className="search" placeholder="Search by client, contact, owner..." value={filter} onChange={e => setFilter(e.target.value)} />
        <select value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
          <option>All</option>
          {STAGES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="stage-lanes">
        {STAGES.filter(s => stageFilter === 'All' || s === stageFilter).map(stage => {
          const items = filtered.filter(e => e.stage === stage);
          if (items.length === 0 && stageFilter === 'All') return null;
          return (
            <div key={stage} className="stage-group">
              <div className="stage-header" style={{ borderLeftColor: STAGE_COLORS[stage] }}>
                <span className="stage-dot" style={{ background: STAGE_COLORS[stage] }} />
                <span>{stage}</span>
                <span className="stage-count">{items.length}</span>
              </div>
              {items.map(e => (
                <div key={e.id} className="card" onClick={() => setModal(e)}>
                  <div className="card-title">{e.client}</div>
                  <div className="card-sub">{e.contact}{e.owner ? ` · ${e.owner}` : ''}</div>
                  {e.value && <div className="card-value">${parseFloat(e.value).toLocaleString()}</div>}
                  {e.nextStep && <div className="card-next"><strong>Next:</strong> {e.nextStep}</div>}
                  <div className="card-footer">
                    {e.renewalDate && <span>Renews {e.renewalDate}</span>}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {e.driveFolder && (
                        <a href={e.driveFolder} target="_blank" rel="noreferrer" onClick={e2 => e2.stopPropagation()}>
                          <ExternalLink size={13} /> Drive
                        </a>
                      )}
                      {e.otterLink && (
                        <a href={e.otterLink} target="_blank" rel="noreferrer" onClick={e2 => e2.stopPropagation()}>
                          <ExternalLink size={13} /> Otter
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {modal && (
        <EngagementModal
          engagement={modal === 'new' ? null : modal}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
      {saving && <div className="saving-toast">Saving to Google Sheets...</div>}
    </div>
  );
}
