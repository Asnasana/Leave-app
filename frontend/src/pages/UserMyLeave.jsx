import React, { useEffect, useMemo, useState } from 'react';

const API = 'http://localhost:5000';
const NAV_LS_KEY = 'leaveapp_user';

function getStoredUser() {
  try {
    const raw = localStorage.getItem(NAV_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.role !== 'employee') return null;
    if (typeof parsed.username !== 'string' || !parsed.username.trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function TextArea({ label, value, onChange, placeholder, rows = 4 }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <textarea
        className="textarea"
        value={value}
        placeholder={placeholder}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function DatePicker({ label, dates, setDates }) {
  const sorted = useMemo(() => [...dates].sort(), [dates]);

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <div className="label">{label}</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            Pick multiple dates (click Add).
          </div>
        </div>
      </div>

      <div className="date-add">
        <input
          className="input"
          type="date"
          onChange={(e) => {
            const v = e.target.value;
            if (!v) return;
            if (sorted.includes(v)) return;
            setDates([...dates, v]);
          }}
        />
        <button className="btn ghost" type="button" onClick={() => setDates([])}>
          Clear
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="emptyBox">No dates selected.</div>
      ) : (
        <div className="chips">
          {sorted.map((d) => (
            <button
              key={d}
              type="button"
              className="chip"
              onClick={() => setDates(dates.filter((x) => x !== d))}
              title="Click to remove"
            >
              {d} <span className="chip-x">✕</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

async function fetchJSON(url) {
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok) throw new Error(text || `Request failed (${res.status})`);
  return JSON.parse(text);
}

export default function UserMyLeave() {
  const [me, setMe] = useState(null);
  const [leaves, setLeaves] = useState([]);

  // form fields (no employee dropdown; uses logged in user)
  const [dates, setDates] = useState([]);
  const [reason, setReason] = useState('');
  const [status] = useState('pending');

  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(UserMyLeave._t);
    UserMyLeave._t = window.setTimeout(() => setToast(null), 3200);
  }

  async function loadMyLeaves(username) {
    const leavesData = await fetchJSON(`${API}/leaves`).catch(() => []);
    const leavesArr = Array.isArray(leavesData) ? leavesData : [];
    const my = leavesArr.filter((l) => l?.employee === username);
    setLeaves(my);
  }

  useEffect(() => {
    const stored = getStoredUser();
    setMe(stored);
  }, []);

  useEffect(() => {
    if (!me?.username) return;
    loadMyLeaves(me.username).catch((e) => showToast('error', e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.username]);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (!me?.username) throw new Error('Not logged in');
      if (!dates.length) throw new Error('Select at least one date');
      if (!reason.trim()) throw new Error('Reason is required');

      // backend persists only fullDay/halfDay arrays.
      const fullDay = dates;
      const halfDay = [];

      await fetch(`${API}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: me.username, fullDay, halfDay })
      }).then(async (r) => {
        const text = await r.text();
        if (!r.ok) throw new Error(text || `Request failed (${r.status})`);
      });

      setReason('');
      setDates([]);
      showToast('success', 'Leave marked successfully');
      await loadMyLeaves(me.username);
    } catch (err) {
      showToast('error', err.message);
    }
  }

  if (!me) {
    return (
      <div className="card">
        <h2 className="h2">My Leave</h2>
        <div className="muted">Please log in.</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 10 }}>
        <h2 className="h2" style={{ margin: 0 }}>
          My Leave
        </h2>
        <button
          className="btn ghost"
          type="button"
          onClick={() => loadMyLeaves(me.username).catch((e) => showToast('error', e.message))}
        >
          Refresh
        </button>
      </div>

      <div className="muted" style={{ marginBottom: 14 }}>
        Logged in as <b>{me.username}</b>. Submit your leave dates using the same UI as admin.
      </div>

      <div className="card" style={{ padding: 14, margin: 0 }}>
          <form className="form" onSubmit={handleSubmit}>
            <div className="muted" style={{ marginBottom: 12 }}>
              Status: <b>{status}</b>
            </div>

            <DatePicker label="Calendar date selection" dates={dates} setDates={setDates} />

            <TextArea
              label="Reason"
              value={reason}
              onChange={setReason}
              placeholder="Enter reason..."
              rows={4}
            />

            <button className="btn" type="submit">
              Mark Leave
            </button>

            <div className="muted" style={{ fontSize: 12 }}>
              Note: Current backend stores only full-day dates. UI captures reason/status, but persistence requires extending <code>server.js</code>.
            </div>
          </form>
        </div>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          <div className="toast-title">{toast.type === 'error' ? 'Error' : 'Success'}</div>
          <div className="toast-msg">{toast.message}</div>
          <button className="toast-close" onClick={() => setToast(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}



