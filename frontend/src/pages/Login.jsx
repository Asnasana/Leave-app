import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API = 'http://127.0.0.1:5000';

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

export default function Login({ setUser }) {
  const navigate = useNavigate();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
    window.clearTimeout(Login._t);
    Login._t = window.setTimeout(() => setToast(null), 3200);
  }

  async function handleSubmit(e) {
    // reset toast on each attempt
    setToast(null);
    e.preventDefault();

    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });

      const text = await res.text();

      // Backend returns plain text on error (e.g. "Invalid login")
      if (!res.ok) {
        throw new Error(text || `Request failed (${res.status})`);
      }

      const data = JSON.parse(text);

      const stored = {
        username: data.username,
        role: data.role
      };

      localStorage.setItem(
        'leaveapp_user',
        JSON.stringify(stored)
      );

      // IMPORTANT
      setUser(stored);

      showToast('success', 'Logged in');

      navigate(
        data.role === 'admin'
          ? '/admin'
          : '/user',
        { replace: true }
      );
    } catch (err) {
        showToast('error', err.message || 'Login failed');
      
        // helpful for debugging: show raw error in console
        console.error('Login error:', err);
    }
  }

  return (
    <div className="card">
      <h2 className="h2">Login</h2>
      <div className="muted" style={{ marginBottom: 14 }}>
        Demo credentials: <b>admin</b> / <b>admin123</b>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <TextInput
          label="Username"
          value={username}
          onChange={setUsername}
          placeholder="admin"
        />

        <TextInput
          label="Password"
          value={password}
          onChange={setPassword}
          type="password"
          placeholder="admin123"
        />

        <button className="btn" type="submit">
          Login
        </button>
      </form>

      {toast && (
        <div className={`toast ${toast.type}`} style={{ position: 'relative', top: 0, right: 0, marginTop: 14 }}>
          <div className="toast-title">{toast.type === 'error' ? 'Error' : 'Success'}</div>
          <div className="toast-msg">{toast.message}</div>
        </div>
      )}
    </div>
  );
}


