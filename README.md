# CloudJanitor

CloudJanitor is a full-stack MERN application that helps teams track temporary cloud servers, databases, and storage resources so they don't get forgotten and keep costing money. Users can register resources with an owner, owner email, daily cost, and expiry date, view overdue resources and estimated waste on a dashboard, search/filter resources, edit or extend expiry dates, mark resources as removed, delete records, and send automated daily email reminders.

## Features and functionality

- Add a resource with name, owner, owner email, type (`Server` | `Database` | `Storage` | `Other`), daily cost (INR), and expiry date.
- Dashboard showing summary counts (total, active, overdue) and estimated waste, plus a list of overdue resources.
- Search resources by name or owner, filter by status (`active` / `overdue` / `removed`), and clear filters.
- Edit a resource or extend its expiry date (existing records without `ownerEmail` still load and remain editable).
- Mark a resource as removed (sets `removedAt`; excluded from summaries) or delete a record permanently.
- Daily email reminders (`node-cron` at 9:00 AM `Asia/Kolkata` + Nodemailer) to owners of resources expiring tomorrow or already overdue, sent at most once per resource per day (`lastReminderAt` updated only after a successful send).
- Validation in both the UI and the server (required fields, max 60 chars, valid email format, daily cost >= 0, valid dates).
- `removedAt` and `lastReminderAt` are write-protected and set only by the server.
- Desktop- and mobile-friendly UI with loading, empty, and error states.

## Technologies used

- **Client:** React 18 + Vite, plain CSS, Fetch API
- **Server:** Node.js, Express, Mongoose (MongoDB), ES modules, `dotenv`, `cors`, `node-cron`, `nodemailer`
- **Testing:** Jest (unit + API integration + mocked reminder tests), `mongodb-memory-server` (separate in-memory test DB)
- **Build:** Vite production build

## Application architecture and API list

### Server (`server/`)
- `src/index.js` — Express app, CORS, JSON body parsing, global error handler, 404, DB connection, reminder scheduler startup
- `src/config/db.js` — Mongoose connect/disconnect helpers
- `src/models/Resource.js` — Mongoose schema (`ownerEmail`, `lastReminderAt`, `removedAt`, and virtuals `daysOverdue`, `state`, `waste`)
- `src/services/calculations.js` — `computeDaysOverdue`, `computeState`, `computeWaste`, `validateResource`
- `src/services/reminders.js` — `runReminders`, `startReminderSchedule`, `shouldRemindResource`, `buildReminderEmail`, `hasSmtpConfig`
- `src/scripts/remind.js` — CLI runner for `npm run remind`
- `src/controllers/resourceController.js` — route handlers
- `src/routes/resources.js` — API route definitions
- `src/tests/` — unit, reminder, and integration tests

### Client (`client/`)
- `src/main.jsx` — entry point (imports `index.css`)
- `src/App.jsx` — shell with Dashboard / Resources views, filters, and add/edit form orchestration
- `src/components/` — `Dashboard`, `ResourceList`, `ResourceForm`
- `src/hooks/useResources.js` — data fetching and mutations
- `src/services/api.js` — fetch wrapper for `/api`
- `src/utils/calculations.js` — client-side date/currency helpers and validation
- `src/index.css` — responsive styling

### API (`GET /api/resources` returns `{ items, summary }`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/resources?state=&search=` | List resources with optional state filter and search; returns `{ items, summary }` |
| POST | `/api/resources` | Create a resource |
| PUT | `/api/resources/:id` | Update a resource |
| PATCH | `/api/resources/:id/remove` | Mark a resource as removed (sets `removedAt`) |
| DELETE | `/api/resources/:id` | Delete a resource record |

Summary counts exclude removed items. `state` is one of `active`, `overdue`, `removed`.

## Setup and installation

Prerequisites: Node.js >= 18 and MongoDB (for the server). A `.env` file is required for the server.

1. Copy the server env example and edit as needed:
   ```bash
   cp server/.env.example server/.env
   ```
   Set `MONGODB_URI` in `server/.env`. To enable email reminders, also set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` (if omitted, the server logs a warning and runs without reminders).
2. Install server dependencies:
   ```bash
   cd server && npm install
   ```
3. Install client dependencies:
   ```bash
   cd ../client && npm install
   ```

## How to run and test

### Run the server
```bash
cd server
npm start        # port 5000 (also starts daily 9:00 AM Asia/Kolkata reminder schedule if SMTP is configured)
npm run dev      # watch mode
npm run remind   # run the email reminder job once manually for testing
```

### Run the client
```bash
cd client
npm run dev      # Vite dev server on port 5173, proxies /api to :5000
npm run build    # production build
npm run preview  # preview production build
```

### Run tests (server)
```bash
cd server
npm test
```
Runs unit tests (`calculations.test.js`), mocked email reminder tests (`reminders.test.js`), and API integration tests (`resources.integration.test.js`) on an in-memory MongoDB (`mongodb-memory-server`). No real emails are sent during tests.

### Run the client build
```bash
cd client
npm run build
```

## Screenshots

- **Dashboard:**
  ![Dashboard](screenshots/dashboard.png)
- **Resources List:**
  ![Resources](screenshots/resources.png)
- **Email Reminder Output (tested via Ethereal SMTP):**
  ![Email Reminder Output](docs/screenshots/email-reminder.png)

## AI development experience: how I used Code0

I used the Code0 VS Code extension (`frigga.code0`) to understand, review, enhance, and test key parts of the MERN stack implementation:

| # | Activity | How it helped | What I verified | Outcome |
|---|----------|---------------|-----------------|---------|
| 1 | Traced `calculations.js` and `Resource.js` Mongoose virtuals | Explained how `computeDaysOverdue`, `computeState`, and `computeWaste` work and identified that `Resource.js` virtuals (`state` and `waste`) duplicated logic instead of calling `computeState` and `computeWaste` | Opened `server/src/models/Resource.js` and `server/src/services/calculations.js` and confirmed the unused imports and duplicated virtual getters | Understood the calculation pipeline and identified a real refactoring target |
| 2 | Reviewed `client/src/hooks/useResources.js` error handling and state sync | Identified that `change()` delegates mutation errors to `ResourceForm`/`ResourceList`, `loading` only covers list fetching, and the request-ID guard prevents stale list responses from overwriting newer ones | Checked `useResources.js`, `ResourceForm.jsx`, and `ResourceList.jsx` to confirm how local form/dialog errors and list reloads interact | Verified how state synchronization and error boundaries work across the React hook and UI components |
| 3 | Added a "Clear filters" button to `client/src/App.jsx` | Implemented the button to reset `search` and `status` filters and disable itself when both filters are already empty | Verified `npm run build` passed in `client/` and tested clearing search/status filters in the Resources view at `http://localhost:5173/` | Improved UX in the Resources list with a verified production build |
| 4 | Added calendar-day boundary test in `server/src/tests/calculations.test.js` | Suggested a test checking that crossing midnight (< 24h) counts as 1 overdue day | Added the test to `calculations.test.js` and ran `npm test` in `server/` | Improved test coverage for midnight/calendar-day normalization |

## Bugs found and fixed

1. `date-fns` was referenced but not installed → replaced with native `Date` in both server and client calculation modules.
2. Jest's `.bin/jest` shell script cannot be executed directly by `node` on Windows → test script now invokes `node_modules/jest/bin/jest.js` with `--experimental-vm-modules`.
3. `server/src/index.js` auto-started on import and called `process.exit(1)` when MongoDB was unavailable, breaking test imports → startup is now guarded to direct execution only (`npm start`).
4. Integration test used fixed calendar dates (2024/2025) that are all in the past relative to the current date, making every resource overdue → test data now uses dynamic dates relative to `Date.now()`.
5. Client JSX inline styles used unquoted unit values (e.g. `marginTop: 1.5rem`) causing esbuild transform failures → changed to string values (`"1.5rem"`).
6. Component and hook import paths in `client/src/App.jsx` pointed to the wrong directories → corrected to `./components/...` and `./hooks/...`.
7. The dashboard showed zero waste because the list query skipped calculated fields.
8. Search and status filter were missing from the UI.
9. `.env` was not loaded.
10. Special characters in search caused a database error.
11. Editing could shift the expiry time; the form now uses a date only.
12. An item could show as overdue on its expiry day, and an empty daily cost was accepted.

## Known limitations

- Requires a running MongoDB instance; the server will fail to start without one (see `server/.env.example` for the URI).
- No authentication or authorization — any caller can create/update/remove/delete resources.
- Date-based overdue calculations rely on server/system time.
- The client shows a generic error state if the server is down; it does not automatically retry.
- `removedAt` and `lastReminderAt` are write-protected on the server, and the client has no dedicated "extend expiry" workflow separate from the full edit form.
- Scheduled email reminders work only while the server is running; if SMTP settings are missing, the server logs a warning and runs without reminders.

## Verification

- Server unit, reminder, and integration tests: **51 passed** (`3 test suites`: `calculations.test.js`, `reminders.test.js`, `resources.integration.test.js` via `npm test` in `server/`).
- Client production build: succeeds (`npm run build` in `client/`).
