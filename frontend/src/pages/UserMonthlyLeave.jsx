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

function parseYMD(dateStr) {
  const [y, m, d] = (dateStr || '').split('-');
  const yy = Number(y);
  const mm = Number(m);
  const dd = Number(d);
  if (!yy || !mm || !dd) return null;
  return { yy, mm, dd };
}

function toMonthKey(ymd) {
  const p = parseYMD(ymd);
  if (!p) return null;
  const mm = String(p.mm).padStart(2, '0');
  return `${p.yy}-${mm}`; // YYYY-MM
}

function monthKeyToLabel(key) {
  if (!key) return '';
  const [y, m] = key.split('-');
  const monthNames = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];
  const idx = Math.max(1, Number(m));
  return `${monthNames[idx - 1]} ${y}`;
}

async function fetchJSON(url) {
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok) throw new Error(text || `Request failed (${res.status})`);
  return JSON.parse(text);
}

export default function UserMonthlyLeave() {
  const [me, setMe] = useState(null);
  const [allLeaves, setAllLeaves] = useState([]);

  // Used for filtering/grouping; default to current month.
  const [selectedMonthKey, setSelectedMonthKey] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });


  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(UserMonthlyLeave._t);
    UserMonthlyLeave._t = window.setTimeout(() => setToast(null), 3200);
  }

  useEffect(() => {
    const stored = getStoredUser();
    setMe(stored);
  }, []);

  useEffect(() => {
    if (!me?.username) return;
    fetchJSON(`${API}/leaves`)
      .then((data) => {
        const leavesArr = Array.isArray(data) ? data : [];
        // In /leaves the backend stores records as: { employee, fullDay, halfDay }
        const my = leavesArr.filter((l) => l?.employee === me.username);
        setAllLeaves(Array.isArray(my) ? my : []);

      })
      .catch((e) => showToast('error', e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.username]);

  // Build month options: all 12 months of the current year.
  const months = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const list = [];
    for (let m = 1; m <= 12; m++) {
      list.push(`${year}-${String(m).padStart(2, '0')}`);
    }
    return list;
  }, []);


  const monthSummary = useMemo(() => {
    let fullInMonth = [];
    let halfInMonth = [];

    for (const rec of allLeaves || []) {
      const fullDay = rec.fullDay || [];
      const halfDay = rec.halfDay || [];

      fullInMonth = fullInMonth.concat(fullDay.filter((d) => toMonthKey(d) === selectedMonthKey));
      halfInMonth = halfInMonth.concat(halfDay.filter((d) => toMonthKey(d) === selectedMonthKey));
    }

    fullInMonth = [...new Set(fullInMonth)].sort();
    halfInMonth = [...new Set(halfInMonth)].sort();

    return { fullInMonth, halfInMonth };
  }, [allLeaves, selectedMonthKey]);


  if (!me) {
    return (
      <div className="card">
        <h2 className="h2">My Monthly Leaves</h2>
        <div className="muted">Please log in.</div>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 14 }}>
        <h2 className="h2" style={{ marginBottom: 8 }}>My Leave List (Monthly)</h2>
        <div className="muted" style={{ marginBottom: 12 }}>
          Select a month to list your leave dates.
        </div>

        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <label className="field" style={{ flex: '1 1 320px', margin: 0 }}>
            <span className="label">Month</span>
            <select
              className="input"
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthKeyToLabel(m)}
                </option>
              ))}
            </select>
          </label>

          <div className="muted" style={{ minWidth: 220 }}>
            Total: <b>{(monthSummary.fullInMonth.length + monthSummary.halfInMonth.length)}</b> dates
          </div>
        </div>

      </div>


      <div className="card">
        <div className="row-between" style={{ marginBottom: 8 }}>
          <h3 className="h3">Leave table</h3>
          <div className="muted">
            Showing: <b>{monthKeyToLabel(selectedMonthKey)}</b>

          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Full Day Dates</th>
                <th>Half Day Dates</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{me.username}</td>
                <td>{monthSummary.fullInMonth.join(', ') || '—'}</td>
                <td>{monthSummary.halfInMonth.join(', ') || '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {toast && (
          <div className={`toast ${toast.type}`} style={{ position: 'relative', top: 0, right: 0, marginTop: 14 }}>
            <div className="toast-title">{toast.type === 'error' ? 'Error' : 'Success'}</div>
            <div className="toast-msg">{toast.message}</div>
          </div>
        )}
      </div>
    </div>
  );
}

