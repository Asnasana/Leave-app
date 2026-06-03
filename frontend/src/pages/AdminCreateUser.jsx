import React, { useState } from 'react';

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

export default function AdminCreateUser() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [toast, setToast] = useState(null);

  async function createUser(e) {
    e.preventDefault();

    setToast(null);
    try {
      const res = await fetch(`${API}/create-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });

      const text = await res.text();
      if (!res.ok) throw new Error(text || `Request failed (${res.status})`);

      setUsername('');
      setPassword('');
      setToast({ type: 'success', message: 'User created' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  }

  return (
    <div className="card">
      <h2 className="h2">Create User</h2>
      <div className="muted" style={{ marginBottom: 14 }}>
        Create employees that can submit leave.
      </div>

      <form className="form" onSubmit={createUser}>
        <TextInput
          label="Employee username"
          value={username}
          onChange={setUsername}
          placeholder="john"
        />

        <TextInput
          label="Temporary password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="12345"
        />

        <button className="btn" type="submit">
          Create
        </button>
      </form>

      {toast && (
        <div className={`toast ${toast.type}`} style={{ position: 'relative', right: 0, top: 0, marginTop: 14 }}>
          <div className="toast-title">{toast.type === 'error' ? 'Error' : 'Success'}</div>
          <div className="toast-msg">{toast.message}</div>
        </div>
      )}
    </div>
  );
}


