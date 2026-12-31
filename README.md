# CloudJanitor

CloudJanitor is a full-stack MERN application that helps teams track temporary cloud servers and databases so they don't get forgotten and keep costing money. Users can register resources with an owner, daily cost, and expiry date, then view overdue resources and estimated waste on a dashboard, search/filter resources, edit or extend expiry dates, mark resources as removed, or delete records.

## Features and functionality

- Add a resource with name, owner, type (Server | Database | Storage | Other), daily cost (INR), and expiry date.
- Dashboard showing summary counts (total, active, overdue) and estimated waste, plus a list of overdue resources.
- Search resources by name or owner; filter by status (active / overdue / removed).
- Edit a resource or extend its expiry date.
- Mark a resource as removed (sets `removedAt`; excluded from summaries) or delete a record permanently.
- Validation in both the UI and the server (required fields, max 60 chars, daily cost >= 0, valid dates).
- `removedAt` cannot be set directly by the client; only the server sets it via the remove endpoint.
- Desktop- and mobile-friendly UI with loading, empty, and error states.
- Structured architecture: separate routes, model, calculations service, controllers, and UI components.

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

## How to run and test

### Run the server
```
cd server
npm start        # port 5000
npm run dev      # watch mode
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

## Screenshot / demo placeholders

- Dashboard screenshot: `docs/screenshots/dashboard.png` (placeholder — not included)
- Resources list screenshot: `docs/screenshots/resources.png` (placeholder — not included)

## AI development experience: how I used Code0

Code0 was not used to build this project. This application was built directly by the assistant (opencode) from the provided specification. The Code0 task table below is intentionally left empty for you to fill in.

| # | Activity | How it helped | What I verified | Outcome |
|---|----------|---------------|-----------------|---------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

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
