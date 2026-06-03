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

function dateToYear(dateStr) {
  const p = parseYMD(dateStr);
  return p ? p.yy : null;
}

function daysInYearFromLeaves(leaves, year) {
  // Backend stores fullDay + halfDay strings.
  // We'll treat each fullDay = 1 day, halfDay = 0.5 day.
  let total = 0;
  for (const rec of leaves || []) {
    for (const d of rec.fullDay || []) {
      if (dateToYear(d) === year) total += 1;
    }
    for (const d of rec.halfDay || []) {
      if (dateToYear(d) === year) total += 0.5;
    }
  }
  return total;
}

async function fetchJSON(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  if (!res.ok) throw new Error(text || `Request failed (${res.status})`);
  return text ? JSON.parse(text) : null;
}

export default function ProfileSettings() {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);

  // Leave policy (as requested): allowed leave per year 10, remaining shown as 10 - taken
  const TOTAL_LEAVES_PER_YEAR = 12;

  const [leaves, setLeaves] = useState([]);
  const [toast, setToast] = useState(null);

  const [usernameInput, setUsernameInput] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const year = useMemo(() => new Date().getFullYear(), []);

  const takenThisYear = useMemo(() => {
    return daysInYearFromLeaves(leaves, year);
  }, [leaves, year]);

  const remainingThisYear = useMemo(() => {
    return Math.max(0, TOTAL_LEAVES_PER_YEAR - takenThisYear);
  }, [takenThisYear]);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(ProfileSettings._t);
    ProfileSettings._t = window.setTimeout(() => setToast(null), 3200);
  }

  useEffect(() => {
    const stored = getStoredUser();
    setMe(stored);
    setUsernameInput(stored?.username || '');
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!me?.username) return;
    fetchJSON(`${API}/leaves/${encodeURIComponent(me.username)}`)
      .then((data) => setLeaves(Array.isArray(data) ? data : []))
      .catch((e) => showToast('error', e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.username]);

  async function handleUsernameUpdate(e) {
    e.preventDefault();
    try {
      if (!me?.username) throw new Error('Not logged in');
      const newUsername = usernameInput.trim();
      if (!newUsername) throw new Error('Username is required');
      if (newUsername === me.username) {
        showToast('success', 'No changes');
        return;
      }

      await fetchJSON(`${API}/users/${encodeURIComponent(me.username)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newUsername })
      });

      const updated = { ...me, username: newUsername };
      localStorage.setItem(NAV_LS_KEY, JSON.stringify(updated));
      setMe(updated);
      setUsernameInput(newUsername);

      // reload leaves for new username
      const data = await fetchJSON(`${API}/leaves/${encodeURIComponent(newUsername)}`);
      setLeaves(Array.isArray(data) ? data : []);

      showToast('success', 'Username updated');
    } catch (err) {
      showToast('error', err.message);
    }
  }

  async function handlePasswordUpdate(e) {
    e.preventDefault();
    try {
      if (!me?.username) throw new Error('Not logged in');
      if (!currentPassword) throw new Error('Current password is required');
      if (!newPassword) throw new Error('New password is required');
      if (newPassword !== confirmPassword) throw new Error('Passwords do not match');

      await fetchJSON(`${API}/users/${encodeURIComponent(me.username)}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('success', 'Password updated');
    } catch (err) {
      showToast('error', err.message);
    }
  }

  if (loading) return null;

  if (!me) {
    return (
      <div className="card">
        <h2 className="h2">Profile Settings</h2>
        <div className="muted">Please log in.</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 10 }}>
        <h2 className="h2" style={{ margin: 0 }}>
          Profile Settings
        </h2>
      </div>

      <div className="muted" style={{ marginBottom: 14 }}>
        Logged in as <b>{me.username}</b>
      </div>

      <div className="admin-leave-grid">
        <div className="card" style={{ padding: 14, margin: 0 }}>
          <h3 className="h3">Edit Username</h3>

          <form className="form" onSubmit={handleUsernameUpdate}>
            <label className="field">
              <span className="label">New username</span>
              <input
                className="input"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
              />
            </label>

            <button className="btn" type="submit" style={{ marginTop: 10 }}>
              Save Username
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: 14, margin: 0 }}>
          <h3 className="h3">Edit Password</h3>

          <form className="form" onSubmit={handlePasswordUpdate}>
            <label className="field">
              <span className="label">Current password</span>
              <input
                className="input"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="label">New password</span>
              <input
                className="input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="label">Confirm new password</span>
              <input
                className="input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>

            <button className="btn" type="submit" style={{ marginTop: 10 }}>
              Save Password
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: 14, margin: 0 }}>
          <h3 className="h3">Leave Summary</h3>
          <div className="muted" style={{ marginBottom: 10 }}>
            Policy: <b>{TOTAL_LEAVES_PER_YEAR}</b> leaves allowed per year ({year})
          </div>

          <div className="card" style={{ padding: 12, margin: 0 }}>
            <div className="row-between" style={{ marginBottom: 6 }}>
              <div className="muted">Leaves taken (this year)</div>
              <div>
                <b>{takenThisYear}</b>
              </div>
            </div>
            <div className="row-between">
              <div className="muted">Remaining leaves</div>
              <div>
                <b>{remainingThisYear}</b>
              </div>
            </div>
          </div>

          <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            Full-day = 1. Half-day = 0.5.
          </div>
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


