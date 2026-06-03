# leave-app upgrade plan (step-by-step)

## Information gathered
- Frontend is a single-page React app: `frontend/src/App.jsx` with slide-like transitions via `translateX` and opacity.
- Current UI theme is blue/purple and includes a background orb and footer tagline text.
- No session/auth persistence exists: refresh loses `user` state and does not redirect.
- Backend stores users + leaves in `backend/data.json`.
- Backend currently has only: `POST /login`, `POST /create-user`, `POST /leave`, `GET /leaves`.
- Leaves model is flat per employee with `fullDay` and `halfDay` arrays; no statuses.

## Step 1 (UI cleanup + theme update + minimal production polish)
### Frontend changes
- Remove background orb/glow and footer tagline.
- Replace blue/purple theme with sandal/beige palette.
- Keep the slide transitions but make styling production-clean.

### Backend changes
- None.

### Dependent files to edit
- `frontend/src/styles.css`
- `frontend/src/App.jsx`

### Followup steps
- Reload frontend, verify login/admin/leave pages still render.

## Step 2 (Session behavior on refresh + redirect)
- Add session persistence using `localStorage` (or sessionStorage) to store `user`.
- On app mount: if session exists, set user state; if not, force `tab='login'`.

## Step 3 (User management fix)
- Ensure admin-created users are visible immediately:
  - Fetch users list from backend on admin tab load and after create.
- Likely requires a backend endpoint `GET /users`.

## Step 4 (RBAC)
- Enforce permissions server-side:
  - Admin can edit any user leaves.
  - User can only edit own leaves.
- Frontend should respect RBAC (disable edit actions appropriately).

## Step 5 (Leave management calendar feature)
- Introduce a calendar UI (monthly view first) and statuses.
- Requires changing leaves data model + new endpoints for approvals/status.

## Step 6 (Analytics + search/filter + export)
- Admin analytics widgets, filters, CSV export.

## Step 7 (Password change + dark/light toggle)
- Add password change endpoint.
- Theme toggle.


