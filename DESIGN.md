# AeonScan WMS design

## Architecture

The UI is a React single-page application built with TypeScript and Vite. React
Router provides protected routes; Axios centralizes requests, bearer-token
handling and refresh; Recharts renders the auditor occupancy history. Vite
exposes `VITE_API_BASE_URL` and `API_BASE_URL`, with evaluator process values
taking precedence over local `.env` defaults.

The Django REST Framework API is the source of truth for users, warehouse
state, authorization and validation. SimpleJWT handles access/refresh tokens.
SQLite is used for local evaluation; `DATABASE_URL` configures a
PostgreSQL-compatible connection for deployment.

```text
Browser UI ── JWT-authenticated JSON ──> Django REST API ──> SQLite/PostgreSQL
   │                                      │
   ├─ role-aware routes                   ├─ role permissions
   ├─ five-second map refresh             ├─ serializers/validation
   └─ dialogs and dashboards              └─ transactional stock operations
```

## Data relationships

- `User` extends Django's user model and adds `ADMIN`, `AUDITOR` or
  `TECHNICIAN`.
- `WarehouseLocation` stores the grid coordinate and transfer-point marker.
  The seeded grid has 25 locations; A1 is the one transfer point.
- `Pallet` stores a unique pallet number, unique barcode, product, quantity
  and creation timestamp.
- `PalletPlacement` links a pallet to a location and records load/unload
  timestamps. A closed placement is retained as history.
- `Shuttle` stores a unique identifier, status and battery percentage.
- `OccupancyHistory` stores one occupied/free count per date.

Conditional unique database constraints allow at most one active placement
for a location and at most one active placement for a pallet. Foreign keys
protect placement history from accidental deletion of its pallet or location.

## Roles and permissions

| Capability | Admin | Auditor | Technician |
| --- | --- | --- | --- |
| View warehouse, pallet details and shuttle | Yes | Yes | Yes |
| View occupancy dashboard/history | Yes | Yes | No |
| Load and unload pallets | Yes | No | Yes |
| List, create, update and remove managed users | Yes | No | No |

These rules are enforced by Django REST Framework permission classes, not
only by frontend route guards. The role embedded in a JWT is informational;
the API checks the authenticated user's current database role.

## Loading and unloading

Loading validates required text fields, positive integer quantity, unique
pallet number/barcode, a known non-transfer destination and an unoccupied
location. The API performs the check and writes inside a database transaction.
Unique constraints provide a final database-level guard against duplicate
active placements. Success returns the changed location and refreshed map.

Unloading rejects malformed, unknown, transfer and empty locations. Within a
transaction it marks the active placement as unloaded and updates today's
occupancy snapshot. The pallet and closed placement remain in the database
for history; active warehouse queries no longer include that pallet, and the
response identifies A1 as the return point.

## Validation and failure handling

DRF serializers validate load fields and managed-user input. Passwords are
validated against Django's configured validators and saved through
`set_password`. API validation errors use standard DRF error responses; the
UI displays returned messages and keeps failed operations from being
presented as successful.

Unauthenticated API requests receive `401`; an authenticated user without the
required role receives `403`. On an authenticated `401`, the Axios client
shares one refresh request across concurrent calls, retries the original
request once and clears the local session if refresh fails. Network errors
are shown as service-connection errors.

The map and statistics are polled every five seconds. Polling is a UI
consistency mechanism, not a real-time transport guarantee.

## Seven-day history interpretation

The dashboard requests records from today and the previous six calendar days.
The chart plots daily occupied and free location counts out of 24 storage
locations. The seed command fills missing older dates with deterministic
synthetic values and updates today's value from current occupancy. These are
daily snapshots; they are not historical movement events or live telemetry.
If a date has no stored record, the API can return fewer than seven points.

## Trade-offs and limitations

- The local database is SQLite. Django's `select_for_update` locking is not
  equivalent to PostgreSQL row locking; database constraints still protect
  the one-active-placement invariants.
- The seed dataset is intentionally small and synthetic. It does not replace
  operational product, location, user or shuttle data.
- The shuttle view is read-only and has no physical control integration.
- Unloaded pallets remain as historical records, so pallet numbers/barcodes
  cannot be reused.
- Browser JWTs are stored in local storage. Production should use HTTPS and a
  security-reviewed token-storage/session design.
- The original Phase 1 SQLite database was migrated before the custom user
  model. Existing data needs a deliberate migration plan; Phase 2's custom
  user schema should be initialized with a fresh evaluation `SQLITE_PATH`.
- The current hosted service URLs and public repository links are listed in
  the project README; this document describes application architecture rather
  than deployment operations.
