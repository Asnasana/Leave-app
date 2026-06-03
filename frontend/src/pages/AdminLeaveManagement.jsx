import React, { useEffect, useMemo, useState } from 'react';

const API = 'http://localhost:5000';

function TextInput({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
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

function Select({ label, value, onChange, options, placeholder }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function DatePicker({ label, dates, setDates }) {
  // dates: string[] (YYYY-MM-DD)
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

export default function AdminLeaveManagement() {
  const [users, setUsers] = useState([]);
  const [leaves, setLeaves] = useState([]);

  // form fields
  const [employee, setEmployee] = useState('');
  const [leaveType, setLeaveType] = useState('sick');
  const [dates, setDates] = useState([]);
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState('pending');

  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(AdminLeaveManagement._t);
    AdminLeaveManagement._t = window.setTimeout(() => setToast(null), 3200);
  }

  async function loadAll() {
    // backend exposes /leaves and stores created users in data.json.
    // We now load BOTH:
    // - all employees from /users (new endpoint)
    // - leaves from /leaves

    const [leavesData, usersData] = await Promise.all([
      fetchJSON(`${API}/leaves`),
      fetchJSON(`${API}/users`).catch(() => [])
    ]);

    const leavesArr = Array.isArray(leavesData) ? leavesData : [];
    const usersArr = Array.isArray(usersData) ? usersData : [];

    setLeaves(leavesArr);

    const emp = new Set(usersArr.map((u) => u.username).filter(Boolean));

    // Fallback: if /users endpoint isn't available for some reason,
    // infer from leaves so the page still works.
    if (emp.size === 0) {
      (leavesArr || []).forEach((l) => {
        if (l?.employee) emp.add(l.employee);
      });
    }

    const empList = [...emp].sort((a, b) => a.localeCompare(b));
    setUsers(empList);

    if (!employee && empList.length > 0) {
      setEmployee(empList[0]);
    }
  }

  useEffect(() => {
    loadAll().catch((e) => showToast('error', e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const employeeOptions = useMemo(
    () => users.map((u) => ({ value: u, label: u })),
    [users]
  );

  const leaveTypeOptions = useMemo(
    () => [
      { value: 'sick', label: 'Sick Leave' },
      { value: 'casual', label: 'Casual Leave' },
      { value: 'emergency', label: 'Emergency' }
    ],
    []
  );

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (!employee) throw new Error('Employee/User is required');
      if (!dates.length) throw new Error('Select at least one date');
      if (!reason.trim()) throw new Error('Reason is required');

      // Current backend schema supports fullDay/halfDay arrays only.
      // We'll store all selected dates under fullDay. LeaveType/Status/Reason are not persisted in backend JSON
      // (backend would need extension). The UI is still fully functional for date marking.
      const fullDay = dates;
      const halfDay = [];

      await fetch(`${API}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: employee, fullDay, halfDay })
      }).then(async (r) => {
        const text = await r.text();
        if (!r.ok) throw new Error(text || `Request failed (${r.status})`);
      });

      setReason('');
      setDates([]);
      setStatus('pending');
      showToast('success', 'Leave marked successfully');
      await loadAll();
    } catch (err) {
      showToast('error', err.message);
    }
  }

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 10 }}>
        <h2 className="h2" style={{ margin: 0 }}>
          Leave Management
        </h2>
        <button className="btn ghost" type="button" onClick={() => loadAll()}>
          Refresh
        </button>
      </div>

      <div className="muted" style={{ marginBottom: 14 }}>
        Mark leaves for employees (admin) using a calendar date picker.
      </div>

      <div className="admin-leave-grid">
        <div className="card" style={{ padding: 14, margin: 0 }}>
          <form className="form" onSubmit={handleSubmit}>
            <Select
              label="Employee/User"
              value={employee}
              onChange={setEmployee}
              options={employeeOptions}
              placeholder={users.length ? 'Select employee' : 'No employees found yet (create user & mark leave)' }
            />

            <Select
              label="Leave Type"
              value={leaveType}
              onChange={setLeaveType}
              options={leaveTypeOptions}
            />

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
              Note: Current backend stores only full-day dates. UI captures Leave Type / Status / Reason, but persistence requires extending <code>server.js</code>.
            </div>
          </form>
        </div>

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


