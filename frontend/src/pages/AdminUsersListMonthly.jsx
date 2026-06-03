import React, { useEffect, useMemo, useState } from 'react';

const API = 'http://localhost:5000';

function parseYMD(dateStr) {
  // Accepts: YYYY-MM-DD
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

export default function AdminUsersListMonthly() {
  const [allLeaves, setAllLeaves] = useState([]);
  const [users, setUsers] = useState([]);
  const [monthKey, setMonthKey] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });

  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(AdminUsersListMonthly._t);
    AdminUsersListMonthly._t = window.setTimeout(() => setToast(null), 3200);
  }

  async function loadAll() {
    const [leavesRes, usersRes] = await Promise.all([
      fetch(`${API}/leaves`),
      fetch(`${API}/users`)
    ]);
    if (!leavesRes.ok) throw new Error(`Failed to load leaves (${leavesRes.status})`);
    const leavesData = await leavesRes.json();
    const leaves = Array.isArray(leavesData) ? leavesData : [];
    setAllLeaves(leaves);

    const allNames = new Set(leaves.map((l) => l.employee).filter(Boolean));
    if (usersRes.ok) {
      const usersData = await usersRes.json();
      (Array.isArray(usersData) ? usersData : []).forEach((u) => {
        if (u.username) allNames.add(u.username);
      });
    }
    setUsers([...allNames].sort());
  }

  useEffect(() => {
    loadAll().catch((e) => showToast('error', e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const months = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const list = [];
    for (let m = 1; m <= 12; m++) {
      list.push(`${year}-${String(m).padStart(2, '0')}`);
    }
    return list;
  }, []);

  const monthSummaryByUser = useMemo(() => {
    const byUser = {};

    for (const rec of allLeaves || []) {
      const employee = rec.employee;
      const fullDay = rec.fullDay || [];
      const halfDay = rec.halfDay || [];

      const fullInMonth = fullDay.filter((d) => toMonthKey(d) === monthKey);
      const halfInMonth = halfDay.filter((d) => toMonthKey(d) === monthKey);

      if (!byUser[employee]) {
        byUser[employee] = { fullInMonth: [], halfInMonth: [] };
      }
      byUser[employee].fullInMonth = fullInMonth;
      byUser[employee].halfInMonth = halfInMonth;
    }

    return byUser;
  }, [allLeaves, monthKey]);

  const usersInThisMonth = useMemo(() => {
    return users.filter((u) => {
      const s = monthSummaryByUser[u];
      const count = (s?.fullInMonth?.length || 0) + (s?.halfInMonth?.length || 0);
      return count > 0;
    });
  }, [users, monthSummaryByUser]);

  return (
    <div>
      <div className="card" style={{ marginBottom: 14 }}>
        <h2 className="h2" style={{ marginBottom: 8 }}>
          Users Leave List (Monthly)
        </h2>
        <div className="muted" style={{ marginBottom: 12 }}>
          Select a month to list leave dates for each user.
        </div>

        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <label className="field" style={{ flex: '1 1 320px', margin: 0 }}>
            <span className="label">Month</span>
            <select
              className="input"
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthKeyToLabel(m)}
                </option>
              ))}
            </select>
          </label>

          <div className="muted" style={{ minWidth: 220 }}>
            Users with leave in this month: <b>{usersInThisMonth.length}</b>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row-between" style={{ marginBottom: 8 }}>
          <h3 className="h3">Leave table</h3>
          <div className="muted">
            Showing: <b>{monthKeyToLabel(monthKey)}</b>
          </div>
        </div>

        {users.length === 0 ? (
          <div className="empty">No users/leaves found yet. Create users and save leave first.</div>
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
                {users.map((u) => {
                  const s = monthSummaryByUser[u] || { fullInMonth: [], halfInMonth: [] };
                  return (
                    <tr key={u}>
                      <td>{u}</td>
                      <td>{(s.fullInMonth || []).join(', ') || '—'}</td>
                      <td>{(s.halfInMonth || []).join(', ') || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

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


