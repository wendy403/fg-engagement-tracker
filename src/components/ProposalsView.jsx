import { useState } from 'react';
import { Plus, ExternalLink, ChevronDown } from 'lucide-react';
import { addProposal, updateProposal } from '../lib/sheetsApi';

const STAGES = ['Prospect', 'Proposal Sent', 'In Review', 'Negotiating', 'Won', 'Lost', 'On Hold'];

const STAGE_COLORS = {
  'Prospect': '#6b7280',
  'Proposal Sent': '#3b82f6',
  'In Review': '#f59e0b',
  'Negotiating': '#8b5cf6',
  'Won': '#10b981',
  'Lost': '#ef4444',
  'On Hold': '#9ca3af',
};

function newId() {
  return `P-${Date.now()}`;
}

function ProposalModal({ proposal, onSave, onClose }) {
  const [form, setForm] = useState(proposal || {
    id: newId(), client: '', contact: '', email: '', stage: 'Prospect',
    value: '', submittedDate: '', proposalDoc: '', lastActivity: '',
    nextStep: '', notes: '', owner: '', tags: '',
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{proposal ? 'Edit Proposal' : 'New Proposal'}</h2>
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
          <label>Submitted Date<input type="date" value={form.submittedDate} onChange={e => set('submittedDate', e.target.value)} /></label>
          <label>Proposal Doc URL<input value={form.proposalDoc} onChange={e => set('proposalDoc', e.target.value)} placeholder="https://docs.google.com/..." /></label>
          <label>Owner<input value={form.owner} onChange={e => set('owner', e.target.value)} /></label>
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

export default function ProposalsView({ proposals, setProposals, signedIn }) {
  const [modal, setModal] = useState(null); // null | 'new' | proposal obj
  const [filter, setFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [saving, setSaving] = useState(false);

  const filtered = proposals.filter(p => {
    const matchText = !filter || [p.client, p.contact, p.owner].join(' ').toLowerCase().includes(filter.toLowerCase());
    const matchStage = stageFilter === 'All' || p.stage === stageFilter;
    return matchText && matchStage;
  });

  async function handleSave(form) {
    setSaving(true);
    const existing = proposals.findIndex(p => p.id === form.id);
    if (existing === -1) {
      if (signedIn) await addProposal(form);
      setProposals(prev => [...prev, form]);
    } else {
      if (signedIn) await updateProposal(form, existing);
      setProposals(prev => prev.map((p, i) => i === existing ? form : p));
    }
    setSaving(false);
    setModal(null);
  }

  const totalValue = filtered.reduce((s, p) => s + (parseFloat(p.value) || 0), 0);
  const wonValue = filtered.filter(p => p.stage === 'Won').reduce((s, p) => s + (parseFloat(p.value) || 0), 0);

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>Research Proposals</h1>
          <div className="stats-row">
            <span className="stat">{filtered.length} proposals</span>
            <span className="stat">${totalValue.toLocaleString()} pipeline</span>
            <span className="stat won">${wonValue.toLocaleString()} won</span>
          </div>
        </div>
        <button className="btn-primary" onClick={() => setModal('new')}>
          <Plus size={16} /> New Proposal
        </button>
      </div>

      <div className="filters">
        <input className="search" placeholder="Search by client, contact, owner..." value={filter} onChange={e => setFilter(e.target.value)} />
        <select value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
          <option>All</option>
          {STAGES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="stage-lanes">
        {STAGES.filter(s => stageFilter === 'All' || s === stageFilter).map(stage => {
          const items = filtered.filter(p => p.stage === stage);
          if (items.length === 0 && stageFilter === 'All') return null;
          return (
            <div key={stage} className="stage-group">
              <div className="stage-header" style={{ borderLeftColor: STAGE_COLORS[stage] }}>
                <span className="stage-dot" style={{ background: STAGE_COLORS[stage] }} />
                <span>{stage}</span>
                <span className="stage-count">{items.length}</span>
              </div>
              {items.map(p => (
                <div key={p.id} className="card" onClick={() => setModal(p)}>
                  <div className="card-title">{p.client}</div>
                  <div className="card-sub">{p.contact}{p.owner ? ` · ${p.owner}` : ''}</div>
                  {p.value && <div className="card-value">${parseFloat(p.value).toLocaleString()}</div>}
                  {p.nextStep && <div className="card-next"><strong>Next:</strong> {p.nextStep}</div>}
                  <div className="card-footer">
                    {p.submittedDate && <span>{p.submittedDate}</span>}
                    {p.proposalDoc && (
                      <a href={p.proposalDoc} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>
                        <ExternalLink size={13} /> Doc
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {modal && (
        <ProposalModal
          proposal={modal === 'new' ? null : modal}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
      {saving && <div className="saving-toast">Saving to Google Sheets...</div>}
    </div>
  );
}
