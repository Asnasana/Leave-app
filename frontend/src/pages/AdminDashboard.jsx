import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  return (
    <div className="card">
      <h2 className="h2">Admin Dashboard</h2>

      <div className="muted" style={{ marginBottom: 14 }}>
        Choose what to manage:
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link
          to="/admin/create-user"
          className="btn"
          style={{ textDecoration: 'none' }}
        >
          Create User
        </Link>

        <Link
          to="/admin/users-leaves"
          className="btn"
          style={{ textDecoration: 'none' }}
        >
          Users Leave List (Monthly)
        </Link>

        <Link
          to="/admin/users-leaves-with-holidays"
          className="btn"
          style={{ textDecoration: 'none' }}
        >
          Leaves + Holidays
        </Link>
      </div>

    </div>
  );
}



