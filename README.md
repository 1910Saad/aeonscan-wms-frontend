# AeonScan WMS UI

React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Lucide React,
Recharts and Playwright provide the warehouse operations interface.

## Assessment links

- Frontend repository: https://github.com/1910Saad/aeonscan-wms-frontend
- Backend repository: https://github.com/1910Saad/aeonscan-wms-backend
- Hosted UI: https://aeonscan-wms-frontend.vercel.app
- Hosted API: https://aeonscan-wms-api-1910saad.onrender.com

## Project Documentation

- [Design Documentation](./DESIGN.md)
- [AI Usage Declaration](./AI_USAGE.md)
- [Backend Setup and Documentation](https://github.com/1910Saad/aeonscan-wms-backend/blob/main/README.md)

## Local UI setup

Requires Node.js and npm. From this directory:

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Set `VITE_API_BASE_URL` or `API_BASE_URL` to the Django API base URL ending in
`/api`, such as `http://127.0.0.1:8000/api`. An evaluator-provided process
environment value takes precedence over `.env`; `VITE_API_BASE_URL` takes
precedence when both API variables are supplied. Production builds fail if
neither variable is configured, so a deployed bundle cannot silently point to
localhost.

For Vercel, set `VITE_API_BASE_URL` in the project's build environment to the
deployed backend URL, such as `https://<backend-host>/api`. `vercel.json`
rewrites SPA routes to `index.html` for React Router deep links.

`HOST` and `PORT` configure Vite. For example:

```powershell
$env:HOST = "127.0.0.1"
$env:PORT = "5173"
npm start
```

## API setup

The backend is delivered separately. Clone its repository after it is created:

```powershell
git clone https://github.com/1910/aeonscan-wms-backend.git
Set-Location aeonscan-wms-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate --noinput
```

Configure `SQLITE_PATH` for local evaluation, then seed data using private,
environment-provided values for `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD`,
`EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD`,
`EVAL_TECHNICIAN_USERNAME` and `EVAL_TECHNICIAN_PASSWORD`. Start the API with:

```powershell
python manage.py runserver 127.0.0.1:8000 --noreload
```

The local integration run used the usernames `demo_admin`, `demo_auditor` and
`demo_technician`. The seed command has no hardcoded username defaults; it
uses only values supplied through its environment variables. Do not use
assessment or hosted passwords in source files.

See the API repository's `README.md` for complete environment configuration,
database, migration, seed and API details.

## Roles and routes

- **Admin:** dashboard, warehouse, shuttle and user management; may load and
  unload pallets.
- **Auditor:** dashboard, warehouse and shuttle, with read-only access.
- **Technician:** warehouse and shuttle; may load and unload pallets.

Route guards control navigation and improve user experience. Django REST
Framework enforces authorization for every protected API operation.

## API integration

The UI consumes the backend's serialized structures directly:

- Login: `access`, `refresh` and `user`; current user is loaded from
  `/api/auth/me/`.
- Warehouse map: `{ "locations": [...] }`, with `pallet` either `null` or the
  complete active pallet object.
- Warehouse stats/dashboard summary: `occupied_locations`, `free_locations`
  and `occupancy_percentage`.
- Shuttle: array of `identifier`, `status` and `battery_percentage` objects.
- Occupancy history: dated `occupied_count` and `free_count` records.

The warehouse map and statistics refresh every five seconds. Load and unload
operations surface DRF validation errors and refresh the map after success.
The Axios client adds the access token and performs a single-flight refresh
when an authenticated request receives `401`.

## Checks and Playwright

Install Chromium once if it is not already present, then run:

```powershell
npx playwright install chromium
npm run lint
npm run build
npm test
```

`npm test` runs the mocked Chromium UI suite and starts/reuses its local Vite
server. It writes a full JSON report to `playwright-report.json` by default;
set `PLAYWRIGHT_JSON_OUTPUT_FILE` to select another output path.

For browser-to-live-API integration, start Django and the UI separately, then
set the following environment values before `npm test`:

```powershell
$env:WMS_LIVE_INTEGRATION = "1"
$env:UI_BASE_URL = "http://127.0.0.1:5173"
$env:API_BASE_URL = "http://127.0.0.1:8000/api"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "live-playwright-report.json"
npm test
```

`BASE_URL` is also accepted instead of `UI_BASE_URL`. When either external UI
URL is set, Playwright does not start another Vite server. The live suite
requires all six `EVAL_*` username/password variables. It verifies all three
roles, actual pallet detail, technician load/unload, API authorization, admin
user creation and JWT refresh.

## Verification performed

The current local verification used a fresh disposable SQLite database and
temporary environment-only account passwords:

- Django system checks, migrations and migration consistency check passed.
- Django API suite: **8 tests passed**.
- `seed_demo` ran twice; database remained at 25 locations, three sample
  pallets, one shuttle, seven history rows and three demo accounts.
- Frontend lint and production build passed.
- Mocked Chromium suite: **9 passed**.
- Live browser-to-Django Chromium suite: **4 passed**.
- Deployed browser smoke: UI loaded successfully, API health returned **200**,
  and the unauthenticated warehouse-map request returned **401** as expected.
- The complete mocked Chromium JSON report is saved locally as
  `playwright-report.json`; it contains all nine test names, statuses, empty
  error lists, Chromium project details and execution timing. It is ignored by
  Git as generated test output.
- `npm install --dry-run --ignore-scripts --no-audit --no-fund` resolved
  successfully. Dependencies were already installed; no manifest was changed.

The authenticated live integration suite was run against the local Django
service. Authenticated workflows against the hosted API were not run because
hosted evaluation credentials were unavailable. The local test database and
temporary service processes were disposable.

## Known limitations

- The deployed-service smoke check does not verify authenticated hosted
  workflows; the local live integration suite covers those flows.
- Shuttle status and battery are synthetic seeded values; no physical shuttle
  telemetry/control integration exists.
- Historical occupancy is synthetic seed data, not an external event stream.
- SQLite is suitable for local evaluation but has different locking behavior
  from PostgreSQL under concurrent writes.
- An older database migrated before the custom user model needs a planned data
  migration or a fresh `SQLITE_PATH`; it cannot be switched transparently.
- JWTs are held in browser local storage. Production deployment should use
  HTTPS, a managed secret, and a reviewed token-storage/session policy.
