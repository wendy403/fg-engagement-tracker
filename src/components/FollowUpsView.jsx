import { useState } from 'react';
import { Plus, CheckCircle, Circle, AlertCircle } from 'lucide-react';
import { addFollowUp, updateFollowUp } from '../lib/sheetsApi';

const STATUSES = ['Open', 'In Progress', 'Done', 'Blocked'];

function newId() {
  return `F-${Date.now()}`;
}

function daysDue(dateStr) {
  if (!dateStr) return null;
  return Math.round((new Date(dateStr) - new Date()) / 86400000);
}

function DueLabel({ dateStr }) {
  const days = daysDue(dateStr);
  if (days === null) return null;
  if (days < 0) return <span className="due overdue">Overdue {Math.abs(days)}d</span>;
  if (days === 0) return <span className="due today">Due today</span>;
  if (days <= 3) return <span className="due soon">Due in {days}d</span>;
  return <span className="due">{dateStr}</span>;
}

function FollowUpModal({ item, proposals, engagements, onSave, onClose }) {
  const [form, setForm] = useState(item || {
    id: newId(), linkedId: '', linkedType: 'Proposal', client: '',
    action: '', owner: '', dueDate: '', status: 'Open', notes: '',
    createdDate: new Date().toISOString().slice(0, 10),
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const linkedOptions = form.linkedType === 'Proposal' ? proposals : engagements;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{item ? 'Edit Follow-Up' : 'New Follow-Up'}</h2>
        <div className="form-grid">
          <label>Linked To
            <select value={form.linkedType} onChange={e => set('linkedType', e.target.value)}>
              <option>Proposal</option>
              <option>Engagement</option>
            </select>
          </label>
          <label>Select {form.linkedType}
            <select value={form.linkedId} onChange={e => {
              const rec = linkedOptions.find(o => o.id === e.target.value);
              set('linkedId', e.target.value);
              if (rec) set('client', rec.client);
            }}>
              <option value="">— select —</option>
              {linkedOptions.map(o => <option key={o.id} value={o.id}>{o.client}</option>)}
            </select>
          </label>
          <label>Client<input value={form.client} onChange={e => set('client', e.target.value)} /></label>
          <label>Status
            <select value={form.status} onChange={e => set('status', e.target.value)}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="span-2">Action *<input value={form.action} onChange={e => set('action', e.target.value)} placeholder="What needs to happen?" /></label>
          <label>Owner<input value={form.owner} onChange={e => set('owner', e.target.value)} /></label>
          <label>Due Date<input type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} /></label>
          <label className="span-2">Notes<textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} /></label>
        </div>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => { if (form.action) onSave(form); }}>Save</button>
        </div>
      </div>
    </div>
  );
}

export default function FollowUpsView({ followUps, setFollowUps, proposals, engagements, signedIn }) {
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('Open');
  const [saving, setSaving] = useState(false);

  const filtered = followUps.filter(f => {
    const matchText = !filter || [f.client, f.action, f.owner].join(' ').toLowerCase().includes(filter.toLowerCase());
    const matchStatus = statusFilter === 'All' || f.status === statusFilter;
    return matchText && matchStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate) - new Date(b.dueDate);
  });

  async function handleSave(form) {
    setSaving(true);
    const existing = followUps.findIndex(f => f.id === form.id);
    if (existing === -1) {
      if (signedIn) await addFollowUp(form);
      setFollowUps(prev => [...prev, form]);
    } else {
      if (signedIn) await updateFollowUp(form, existing);
      setFollowUps(prev => prev.map((f, i) => i === existing ? form : f));
    }
    setSaving(false);
    setModal(null);
  }

  async function toggleDone(item) {
    const updated = { ...item, status: item.status === 'Done' ? 'Open' : 'Done' };
    await handleSave(updated);
  }

  const overdue = followUps.filter(f => f.status !== 'Done' && daysDue(f.dueDate) < 0).length;

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>Follow-Ups</h1>
          <div className="stats-row">
            <span className="stat">{followUps.filter(f => f.status === 'Open' || f.status === 'In Progress').length} open</span>
            {overdue > 0 && <span className="stat overdue-stat">{overdue} overdue</span>}
          </div>
        </div>
        <button className="btn-primary" onClick={() => setModal('new')}>
          <Plus size={16} /> New Follow-Up
        </button>
      </div>

      <div className="filters">
        <input className="search" placeholder="Search by client, action, owner..." value={filter} onChange={e => setFilter(e.target.value)} />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option>All</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="followup-list">
        {sorted.length === 0 && <div className="empty">No follow-ups found.</div>}
        {sorted.map(item => {
          const days = daysDue(item.dueDate);
          const isDone = item.status === 'Done';
          const isOverdue = !isDone && days !== null && days < 0;
          return (
            <div key={item.id} className={`followup-row ${isDone ? 'done' : ''} ${isOverdue ? 'overdue-row' : ''}`}>
              <button className="check-btn" onClick={() => toggleDone(item)}>
                {isDone ? <CheckCircle size={20} color="#10b981" /> : isOverdue ? <AlertCircle size={20} color="#ef4444" /> : <Circle size={20} color="#9ca3af" />}
              </button>
              <div className="followup-content" onClick={() => setModal(item)}>
                <div className="followup-action">{item.action}</div>
                <div className="followup-meta">
                  <span className="tag">{item.linkedType}</span>
                  {item.client && <span>{item.client}</span>}
                  {item.owner && <span>· {item.owner}</span>}
                  <DueLabel dateStr={item.dueDate} />
                  <span className={`status-badge status-${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modal && (
        <FollowUpModal
          item={modal === 'new' ? null : modal}
          proposals={proposals}
          engagements={engagements}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
      {saving && <div className="saving-toast">Saving to Google Sheets...</div>}
    </div>
  );
}
