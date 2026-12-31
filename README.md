# CloudJanitor

CloudJanitor is a full-stack MERN application that helps teams track temporary cloud servers and databases, so they don't get forgotten and keep costing money. Users register resources with an owner, daily cost and expiry date, then see what is overdue and how much money is estimated to be wasted.

## Features

- Add a resource with name, owner, type (Server, Database, Storage, Other), daily cost (INR) and expiry date
- Dashboard with total, active and overdue counts, estimated waste and a list of overdue resources
- Search by name or owner, filter by status, and clear filters
- Edit a resource or extend its expiry date
- Mark a resource as removed, or delete the record permanently
- Validation in both the UI and the server
- Loading, empty and error states

## User workflows

1. Add a temporary resource with its owner, cost and expiry date.
2. Check the dashboard for overdue resources and estimated waste.
3. Search or filter to find a resource.
4. Extend its expiry date if it is still needed.
5. Mark it removed once it has been deleted in the cloud account.

## Technologies used

- **Client:** React 18, Vite, plain CSS, Fetch API
- **Server:** Node.js, Express, Mongoose, dotenv, cors
- **Database:** MongoDB
- **Testing:** Jest, Supertest, mongodb-memory-server

## Architecture

React client → Express API → Mongoose → MongoDB

**Server (`server/src/`)**
- `index.js`: Express app, error handling and server startup
- `config/db.js`: database connection
- `models/Resource.js`: schema and calculated fields
- `services/calculations.js`: overdue, waste and validation logic
- `controllers/`, `routes/`: request handling and API routes
- `tests/`: unit and integration tests

**Client (`client/src/`)**
- `App.jsx`: Dashboard and Resources views
- `components/`: Dashboard, ResourceList, ResourceForm
- `hooks/useResources.js`: data fetching and updates
- `services/api.js`: API calls
- `utils/calculations.js`: date, currency and validation helpers

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/resources?state=&search=` | List resources with summary |
| POST | `/api/resources` | Add a resource |
| PUT | `/api/resources/:id` | Update a resource |
| PATCH | `/api/resources/:id/remove` | Mark as removed |
| DELETE | `/api/resources/:id` | Delete a record |

## Setup and installation

Requirements: Node.js (current LTS) and MongoDB (local or Atlas).

```bash
cd server
npm install
cd ../client
npm install
```

Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`.

## How to run

Start the server:

```bash
cd server
npm start
```

In a second terminal, start the client:

```bash
cd client
npm run dev
```

Open http://localhost:5173.

## Testing

```bash
cd server
npm test
```

40 unit and API integration tests run against a temporary in-memory MongoDB. The first run may need internet to download it.

Build the client with `npm run build` in `client/`.

## Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Resources
![Resources](screenshots/resources.png)

## AI disclosure

I also used Claude and OpenCode to generate and fix much of the code.

## AI development experience: Code0

I used the Code0 VS Code extension (`frigga.code0`) to understand, review, improve and test parts of the application.

| Task | How Code0 helped | What I verified | Outcome |
|---|---|---|---|
| Traced the calculation logic | Explained the overdue, state and waste calculations and found duplicated logic in `Resource.js` | Compared `Resource.js` with `calculations.js` | Understood the logic and identified a refactoring target |
| Reviewed `useResources.js` | Explained error handling, loading state and protection against outdated responses | Checked the hook, form and list components | Understood how data and errors move through the UI |
| Added "Clear filters" | Implemented the button in `App.jsx` | Ran the build and tested it in the browser | Filters can be reset in one click |
| Added a date boundary test | Suggested a test for crossing midnight | Ran `npm test` (40 of 40 passed) | Better coverage of date calculations |

## Bugs found and fixed

1. `date-fns` was used but not installed. Replaced it with native `Date`.
2. Jest did not run directly on Windows. Updated the test script.
3. Importing the server started it and broke tests. Startup now runs only with `npm start`.
4. Tests used past dates. They now use dates relative to today.
5. Invalid inline style values broke the client build.
6. Incorrect import paths in `App.jsx`.
7. The dashboard showed zero waste.
8. Search and status filter were missing from the UI.
9. The `.env` file was not loaded.
10. Special characters in search caused a database error.
11. Editing could shift the expiry time.
12. Items showed as overdue on their expiry day, and an empty cost was accepted.

## Known limitations

- No login or user roles
- No connection to real cloud providers; details are entered by hand
- Overdue calculations depend on system time
- No automatic retry if the server is down
- No separate "extend" button; expiry is extended through the edit form