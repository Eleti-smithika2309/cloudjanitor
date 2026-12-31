# CloudJanitor

CloudJanitor is a full-stack MERN application that helps teams track temporary cloud servers and databases so they don't get forgotten and keep costing money. Users can register resources with an owner, daily cost, and expiry date, then view overdue resources and estimated waste on a dashboard, search/filter resources, edit or extend expiry dates, mark resources as removed, or delete records.

## Features and functionality

- Add a resource with name, owner, owner email, type (Server, Database, Storage, Other), daily cost (INR) and expiry date
- Daily email reminders (`node-cron` at 9:00 AM `Asia/Kolkata` + Nodemailer) to owners of resources expiring tomorrow or overdue (at most once per resource per day)
- Dashboard with total, active and overdue counts, estimated waste and a list of overdue resources
- Search by name or owner, filter by status, and clear filters
- Edit a resource or extend its expiry date
- Mark a resource as removed, or delete the record permanently
- Validation in both the UI and the server
- Loading, empty and error states

## Technologies used

- Client: React 18 + Vite, plain CSS, fetch API
- Server: Node.js, Express, Mongoose (MongoDB), ES modules, dotenv, cors
- Testing: Jest (unit + API integration), mongodb-memory-server (separate test DB), supertest
- Build: Vite production build

## Application architecture and API list

### Server (`server/`)
- `src/index.js` — Express app, CORS, JSON body parsing, global error handler, 404, DB connection, server startup
- `src/config/db.js` — Mongoose connect/disconnect helpers
- `src/models/Resource.js` — Mongoose schema with virtuals `daysOverdue`, `state`, `waste`
- `src/services/calculations.js` — `computeDaysOverdue`, `computeState`, `computeWaste`, `validateResource`
- `src/controllers/resourceController.js` — route handlers
- `src/routes/resources.js` — API route definitions
- `src/tests/` — unit and integration tests

### Client (`client/`)
- `src/main.jsx` — entry point
- `src/App.jsx` — shell with Dashboard / Resources views and add/edit form orchestration
- `src/components/` — Dashboard, ResourceList, ResourceForm
- `src/hooks/useResources.js` — data fetching and mutations
- `src/services/api.js` — fetch wrapper for `/api`
- `src/utils/calculations.js` — client-side date/currency helpers and validation
- `src/index.css` — plain CSS, responsive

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
   ```
   cp server/.env.example server/.env
   ```
2. Install server dependencies:
   ```
   cd server && npm install
   ```
3. Install client dependencies:
   ```
   cd ../client && npm install
   ```

Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`. To enable email reminders, also set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` in `server/.env` (if omitted, the server logs a warning and runs without reminders).

### Run the server
```
cd server
npm start        # port 5000
npm run dev      # watch mode
```

To run the email reminder job once manually for testing:

```bash
cd server
npm run remind
```

### Run the client
```
cd client
npm run dev          # Vite dev server on port 5173, proxies /api to :5000
npm run build    # production build
npm run preview  # preview production build
```

### Run tests (server)
```
cd server
npm test
```
Runs unit tests for calculations/validation and API integration tests on a separate in-memory test database (mongodb-memory-server).

### Run the client build
```
cd client
npm run build
```



## Screenshots
![Dashboard](screenshots/dashboard.png)
![Resources](screenshots/resources.png)

## AI development experience: how I used Code0

## AI development experience: how I used Code0

I used the Code0 VS Code extension (frigga.code0) to understand, review, refactor, and test key parts of the MERN stack implementation

TASK  1 

Traced `calculations.js` and `Resource.js` Mongoose virtuals Explained how `computeDaysOverdue`, `computeState`, and `computeWaste` work and identified that `Resource.js` virtuals (`state` and `waste`) duplicated logic instead of calling `computeState` and `computeWaste` 
Opened `server/src/models/Resource.js` and `server/src/services/calculations.js` and confirmed the unused imports and duplicated virtual getters 
Understood the calculation pipeline and identified a real refactoring target for Task 2 

TASK 2

 Reviewed `client/src/hooks/useResources.js` error handling and state sync Identified that `change()` delegates mutation errors to `ResourceForm`/`ResourceList`, `loading` only covers list fetching, and the request-ID guard prevents stale list responses from overwriting newer ones 
 Checked `useResources.js`, `ResourceForm.jsx`, and `ResourceList.jsx` to confirm how local form/dialog errors and list reloads interact 
 Verified how state synchronization and error boundaries work across the React hook and UI components 

 TASK 3

 Added a "Clear filters" button to `client/src/App.jsx` 
 Implemented the button to reset `search` and `status` filters and disable itself when both filters are already empty 
 Verified `npm run build` passed in `client/` and tested clearing search/status filters in the Resources view at `http://localhost:5173/` 
Improved UX in the Resources list with a verified production build 

TASK 4

Added calendar-day boundary test in `server/src/tests/calculations.test.js` 
Suggested a test checking that crossing midnight (< 24h) counts as 1 overdue day
Added the test to `calculations.test.js` and ran `npm test` in `server/` (40/40 tests passing) 
Improved test coverage for midnight/calendar-day normalization   


## Bugs found and fixed

During development the following real issues were encountered and fixed:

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
- `removedAt` is write-protected on the server but the client has no dedicated "extend expiry" workflow separate from the full edit form.

## Verification

- Server unit + integration tests: 39 passed (`npm test` in `server/`)
- Client production build: succeeds (`npm run build` in `client/`)

## How to run the app

1. Start MongoDB locally (or set `MONGODB_URI` in `server/.env` to a remote instance).
2. `cd server && npm start`
3. `cd client && npm run dev`
4. Open `http://localhost:5173`

- Scheduled email reminders work only while the server is running