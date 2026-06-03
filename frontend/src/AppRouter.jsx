import React, { useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate
} from 'react-router-dom';

import Login from './pages/Login.jsx';

import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminCreateUser from './pages/AdminCreateUser.jsx';
import AdminUsersListMonthly from './pages/AdminUsersListMonthly.jsx';
import AdminLeaveManagement from './pages/AdminLeaveManagement.jsx';
import AdminUserLeavesWithHolidays from './pages/AdminUserLeavesWithHolidays.jsx';


import UserDashboard from './pages/UserDashboard.jsx';
import UserMyLeave from './pages/UserMyLeave.jsx';
import UserMonthlyLeave from './pages/UserMonthlyLeave.jsx';

import ProfileSettings from './pages/ProfileSettings.jsx';

const NAV_LS_KEY = 'leaveapp_user';

function getStoredUser() {
  try {
    const raw = localStorage.getItem(NAV_LS_KEY);

    if (!raw || raw === 'undefined' || raw === 'null') {
      return null;
    }

    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    if (
      parsed.role !== 'admin' &&
      parsed.role !== 'employee'
    ) {
      return null;
    }

    if (
      typeof parsed.username !== 'string' ||
      parsed.username.trim().length === 0
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function AppShell({ user, onLogout, children }) {
  const role = user?.role;

  const navItems = useMemo(() => {
    if (!role) return [];

    if (role === 'admin') {
      return [
        { to: '/admin', label: 'Dashboard' },
        { to: '/admin/create-user', label: 'Create User Page' },
        { to: '/admin/users-leaves', label: 'Users Leave List (Monthly)' },
        { to: '/admin/leave-management', label: 'Leave Management Page' }
      ];
    }

      return [
      { to: '/user', label: 'Dashboard' },
      { to: '/user/my-leave', label: 'My Leave Page' },
      { to: '/user/my-monthly-leaves', label: 'My Monthly Leaves' },
      { to: '/user/profile', label: 'Profile Settings' }
    ];
  }, [role]);

  return (
    <div className="app">
      <div className="shell">
        <header className="topbar">
          <div className="brand">Leave Management</div>

          <div className="right">
            {user ? (
              <>
                <span className="pill">{user.username}</span>
                <span className="pill subtle">{user.role}</span>

                <button
                  className="btn ghost"
                  onClick={onLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <span className="pill subtle">
                Login to continue
              </span>
            )}
          </div>
        </header>

        {user && navItems.length > 0 && (
          <div
            className="card"
            style={{ marginBottom: 14 }}
          >
            <div
              className="row-between"
              style={{ marginBottom: 8 }}
            >
              <div className="muted">Navigation</div>

              <div className="muted">
                {role === 'admin'
                  ? 'Admin Pages'
                  : 'User Pages'}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap'
              }}
            >
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="btn ghost"
                  style={{ textDecoration: 'none' }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        <main
          className="panel"
          aria-live="polite"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

function RequireRole({ user, role, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    return (
      <Navigate
        to={
          user.role === 'admin'
            ? '/admin'
            : '/user'
        }
        replace
      />
    );
  }

  return children;
}

function RouterContent() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = getStoredUser();

    setUser(stored);

    setLoading(false);

    const onStorage = () => {
      setUser(getStoredUser());
    };

    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener(
        'storage',
        onStorage
      );
    };
  }, []);

  const onLogout = () => {
    try {
      localStorage.removeItem(NAV_LS_KEY);
      sessionStorage.clear();
    } catch (err) {
      console.error(err);
    }

    setUser(null);

    navigate('/login', { replace: true });
  };

  if (loading) {
    return null;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate
              to={
                user.role === 'admin'
                  ? '/admin'
                  : '/user'
              }
              replace
            />
          ) : (
            <Login setUser={setUser} />
          )
        }
      />

      <Route
        path="/"
        element={
          <Navigate
            to={
              user
                ? user.role === 'admin'
                  ? '/admin'
                  : '/user'
                : '/login'
            }
            replace
          />
        }
      />

      {/* ADMIN */}

      <Route
        path="/admin"
        element={
          <RequireRole
            user={user}
            role="admin"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <AdminDashboard />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/admin/create-user"
        element={
          <RequireRole
            user={user}
            role="admin"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <AdminCreateUser />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/admin/users-leaves"
        element={
          <RequireRole
            user={user}
            role="admin"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <AdminUsersListMonthly />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/admin/leave-management"
        element={
          <RequireRole
            user={user}
            role="admin"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <AdminLeaveManagement />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/admin/users-leaves-with-holidays"
        element={
          <RequireRole
            user={user}
            role="admin"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <AdminUserLeavesWithHolidays />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/user"
        element={
          <RequireRole
            user={user}
            role="employee"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <UserDashboard />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/user/my-leave"
        element={
          <RequireRole
            user={user}
            role="employee"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <UserMyLeave />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/user/profile"
        element={
          <RequireRole
            user={user}
            role="employee"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <ProfileSettings />
            </AppShell>
          </RequireRole>
        }
      />

      <Route
        path="/user/my-monthly-leaves"
        element={
          <RequireRole
            user={user}
            role="employee"
          >
            <AppShell
              user={user}
              onLogout={onLogout}
            >
              <UserMonthlyLeave />
            </AppShell>
          </RequireRole>
        }
      />

      {/* FALLBACK */}


      <Route
        path="*"
        element={
          <Navigate
            to={
              user
                ? user.role === 'admin'
                  ? '/admin'
                  : '/user'
                : '/login'
            }
            replace
          />
        }
      />
    </Routes>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <RouterContent />
    </BrowserRouter>
  );
} 