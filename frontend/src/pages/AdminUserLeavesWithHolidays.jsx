import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000';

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

function parseMonthKey(key) {
  if (!key || typeof key !== 'string') return null;
  const m = key.match(/^(\d{4})-(\d{2})$/);
  if (!m) return null;
  return { y: m[1], mm: m[2] };
}

async function fetchJSON(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  if (!res.ok) throw new Error(text || `Request failed (${res.status})`);
  return text ? JSON.parse(text) : null;
}

async function fetchLeaves() {
  const data = await fetchJSON(`${API}/leaves`).catch(() => []);
  return Array.isArray(data) ? data : [];
}

async function fetchUsers() {
  // Admin dropdown uses /users; backend provides it.
  const data = await fetchJSON(`${API}/users`).catch(() => []);
  return Array.isArray(data) ? data : [];
}

async function fetchHolidays() {
  const data = await fetchJSON(`${API}/holidays`).catch(() => []);
  return Array.isArray(data) ? data : [];
}

function uniq(arr) {
  return [...new Set(arr)];
}

function DateInputList({ dates, setDates }) {
  // dates as string[] (YYYY-MM-DD). UI collects one date at a time then add.
  const [draft, setDraft] = useState('');

  return (
    <div>
      <div className="row-between" style={{ marginBottom: 10 }}>
        <div className="muted">Holiday dates for this month</div>
        <button
          className="btn ghost"
          type="button"
          onClick={() => setDates([])}
        >
          Clear
        </button>
      </div>

      <div className="row-between" style={{ gap: 10, alignItems: 'flex-end' }}>
        <label className="field" style={{ flex: '1 1 220px' }}>
          <span className="label">Add date</span>
          <input
            className="input"
            type="date"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <button
          className="btn"
          type="button"
          onClick={() => {
            if (!draft) return;
            if (dates.includes(draft)) return;
            setDates(uniq([...dates, draft]));
            setDraft('');
          }}
        >
          Add
        </button>
      </div>

      <div style={{ marginTop: 12 }}>
        {dates.length === 0 ? (
          <div className="emptyBox">No holiday dates added.</div>
        ) : (
          <div className="chips">
            {([...dates]).sort().map((d) => (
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
    </div>
  );
}

export default function AdminUserLeavesWithHolidays() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);

  const [monthKey, setMonthKey] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });

  const [toast, setToast] = useState(null);

  const [holidayDatesDraft, setHolidayDatesDraft] = useState([]);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(AdminUserLeavesWithHolidays._t);
    AdminUserLeavesWithHolidays._t = window.setTimeout(() => setToast(null), 3200);
  }

  async function loadAll() {
    const [usersArr, leavesArr, holArr] = await Promise.all([
      fetchUsers(),
      fetchLeaves(),
      fetchHolidays()
    ]);

    setUsers(usersArr);
    setLeaves(leavesArr);
    setHolidays(holArr);
  }

  useEffect(() => {
    loadAll().catch((e) => showToast('error', e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep draft in sync with selected month + existing holidays
  useEffect(() => {
    const mk = parseMonthKey(monthKey);
    if (!mk) return;

    const existing = (holidays || []).find((h) => h.monthKey === monthKey);
    const dates = existing?.dates || [];
    setHolidayDatesDraft([...dates]);
  }, [monthKey, holidays]);

  const months = useMemo(() => {
    // Show last 12 months + current month.
    const now = new Date();
    const list = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      list.push(`${y}-${m}`);
    }
    return list;
  }, []);

  const monthHolidays = useMemo(() => {
    // Only show holidays within monthKey.
    const list = holidayDatesDraft || [];
    const ym = monthKey.split('-')[0];
    const mm = monthKey.split('-')[1];
    return list.filter((d) => d?.startsWith(`${ym}-${mm}-`)).sort();
  }, [holidayDatesDraft, monthKey]);

  const usersWithLeaves = useMemo(() => {
    const result = [];

    for (const u of users || []) {
      const rec = (leaves || []).find((l) => l.employee === u.username);
      const fullDay = rec?.fullDay || [];
      const halfDay = rec?.halfDay || [];

      const inMonthFull = fullDay.filter((d) => d?.startsWith(`${monthKey}-`));
      const inMonthHalf = halfDay.filter((d) => d?.startsWith(`${monthKey}-`));

      result.push({ username: u.username, inMonthFull, inMonthHalf });
    }

    // If there are leaves without matching user list, include them as well.
    const leafEmployees = uniq((leaves || []).map((l) => l.employee)).sort();
    for (const emp of leafEmployees) {
      if (!result.find((r) => r.username === emp)) {
        const rec = (leaves || []).find((l) => l.employee === emp);
        const fullDay = rec?.fullDay || [];
        const halfDay = rec?.halfDay || [];
        result.push({
          username: emp,
          inMonthFull: fullDay.filter((d) => d?.startsWith(`${monthKey}-`)),
          inMonthHalf: halfDay.filter((d) => d?.startsWith(`${monthKey}-`))
        });
      }
    }

    // sort by username
    result.sort((a, b) => a.username.localeCompare(b.username));
    return result;
  }, [users, leaves, monthKey]);

  async function saveHolidays() {
    try {
      const mk = parseMonthKey(monthKey);
      if (!mk) throw new Error('Invalid month');

      if (!holidayDatesDraft || holidayDatesDraft.length === 0) {
        showToast('error', 'Add at least one holiday date');
        return;
      }

      await fetchJSON(`${API}/holidays`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthKey, dates: holidayDatesDraft })
      });

      await loadAll();
      showToast('success', 'Holidays saved');
    } catch (e) {
      showToast('error', e.message);
    }
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <h2 className="h2" style={{ margin: 0 }}>Users Leaves + Holidays</h2>
          <button className="btn ghost" type="button" onClick={() => loadAll()}>
            Refresh
          </button>
        </div>

        <div className="muted" style={{ marginBottom: 12 }}>
          Admin can view all users’ leaves for the selected month and add holiday dates for that month.
        </div>

        <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <label className="field" style={{ flex: '1 1 240px', margin: 0 }}>
            <span className="label">Month</span>
            <select className="input" value={monthKey} onChange={(e) => setMonthKey(e.target.value)}>
              {months.map((m) => (
                <option key={m} value={m}>{monthKeyToLabel(m)}</option>
              ))}
            </select>
          </label>

          <div className="muted" style={{ minWidth: 220 }}>
            Holidays: <b>{monthHolidays.length}</b>
          </div>
        </div>
      </div>

      <div className="admin-leave-grid">
        <div className="card" style={{ padding: 14, margin: 0 }}>
          <h3 className="h3" style={{ marginTop: 0 }}>All users leaves ({monthKeyToLabel(monthKey)})</h3>

          {usersWithLeaves.length === 0 ? (
            <div className="emptyBox">No leaves yet.</div>
          ) : (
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
                  {usersWithLeaves.map((u) => (
                    <tr key={u.username}>
                      <td>{u.username}</td>
                      <td>{u.inMonthFull.join(', ') || '—'}</td>
                      <td>{u.inMonthHalf.join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 14, margin: 0 }}>
          <h3 className="h3" style={{ marginTop: 0 }}>Holiday list for {monthKeyToLabel(monthKey)}</h3>

          <DateInputList dates={holidayDatesDraft} setDates={setHolidayDatesDraft} />

          <div className="row-between" style={{ marginTop: 14 }}>
            <div className="muted" style={{ fontSize: 12 }}>
              These holidays are added by admin only.
            </div>
            <button className="btn" type="button" onClick={saveHolidays}>Save Holidays</button>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          <div className="toast-title">{toast.type === 'error' ? 'Error' : 'Success'}</div>
          <div className="toast-msg">{toast.message}</div>
          <button className="toast-close" onClick={() => setToast(null)} aria-label="Dismiss">✕</button>
        </div>
      )}
    </div>
  );
}

