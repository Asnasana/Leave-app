import { useEffect, useState } from 'react';

const API = 'http://localhost:5000';

export default function UserDashboard() {
  const [holidays, setHolidays] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API}/holidays`)
      .then((r) => r.json())
      .then((data) => setHolidays(Array.isArray(data) ? data : []))
      .catch(() => setError('Failed to load holidays'));
  }, []);

  // Flatten all holiday dates with their monthKey for display
  const allDates = holidays.flatMap((h) =>
    (h.dates || []).map((d) => ({ date: d, monthKey: h.monthKey }))
  ).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="card">
      <h2 className="h2">User Dashboard</h2>
      <div className="muted" style={{ marginBottom: 18 }}>Select a User page from the navigation.</div>

      <h3 className="h3">Public Holidays</h3>
      {error && <div className="muted" style={{ color: 'salmon' }}>{error}</div>}
      {!error && allDates.length === 0 ? (
        <div className="emptyBox">No holidays added yet.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Month</th>
              </tr>
            </thead>
            <tbody>
              {allDates.map((h, i) => (
                <tr key={h.date}>
                  <td>{i + 1}</td>
                  <td>{h.date}</td>
                  <td>{h.monthKey}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

