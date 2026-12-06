# EventPulse

EventPulse is a demo event operations application with a React dashboard, an Express API, PostgreSQL persistence (with an optional single-process JSON demo fallback), bearer-token administrator protection, and a multi-stage Docker image.

## What the application does

- Administrators can create events with dates, locations and seating limits.
- Administrators can register attendees and mark them checked in.
- PostgreSQL uses row-level transactional locking to enforce capacity across concurrent servers, with a unique database index on case-insensitive attendee emails per event. JSON demo mode retains its single-process protections.
- The dashboard includes live counts, event search, availability filters and accessible feedback.
- `GET /api/health` exposes a basic process-health response; `GET /metrics` provides Prometheus metrics.

## Requirements and local setup

Use Node.js 22. Never commit real administrator tokens.

```bash
npm install
export EVENTPULSE_ADMIN_TOKEN="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
npm run dev
```

Open the URL printed by Vite, then enter the **same token** in the dashboard's sign-in form. The token is held in application memory only (not localStorage or cookies). If a browser reloads, sign in again. For a production-style local run:

```bash
npm run check
npm test
npm run build
NODE_ENV=production npm start
```

The API uses port 3001 by default; the Vite development server proxies `/api` to it. To use another port, configure both PORT and the Vite proxy as required. Production refuses to start without an `EVENTPULSE_ADMIN_TOKEN` of at least 32 characters; requests also fail closed when a token is absent.

## PostgreSQL database (Step 3)

The backend now supports **PostgreSQL** when `DATABASE_URL` is set. The service initializes the idempotent schema from `db/schema.sql` on startup. The schema includes `events` and `attendees` tables, foreign keys, check constraints, case-insensitive unique registration index, and indexes for lookups.

Create an empty PostgreSQL database with a **dedicated non-superuser application role** and grant only the schema/table permissions needed for this demo. Configure a secret connection URL in your deployment environment (never commit it):

```bash
export DATABASE_URL='postgres://eventpulse:YOUR_PASSWORD@localhost:5432/eventpulse'
export EVENTPULSE_ADMIN_TOKEN="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
npm install
npm run dev
```

The server fails startup if configured PostgreSQL is unreachable or schema initialization fails. In PostgreSQL mode every event registration executes inside a transaction with `SELECT ... FOR UPDATE` on the event row before checking capacity; the unique index independently prevents duplicate email registrations across concurrent processes. All SQL uses parameterized queries. Check-in timestamps are idempotent. Read responses preserve the existing frontend API shape.

To validate against a disposable database, set `TEST_DATABASE_URL` to its connection URL and run `npm test`. CI automatically creates an isolated PostgreSQL service and runs the integration tests without needing an Azure subscription.

**Do not point tests at a production database.** The integration test creates disposable event records; it does not delete existing data. Before production use, establish a versioned migration process, database backups/restore drills, secret rotation, monitoring, retention rules, TLS configuration, and least-privilege roles. The optional JSON fallback remains for local demos when `DATABASE_URL` is absent and is **not** safe for multiple instances.

## API

| Method | Path | Authorization | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Basic process health |
| GET | `/metrics` | Public | Prometheus metrics (restrict network access in deployments) |
| GET | `/api/events` | Admin bearer | Read events and attendee details |
| POST | `/api/events` | Admin bearer | Create event |
| POST | `/api/events/:id/register` | Admin bearer | Register attendee |
| POST | `/api/events/:eventId/attendees/:attendeeId/check-in` | Admin bearer | Check in attendee |

Authorization header: `Authorization: Bearer YOUR_ADMIN_TOKEN`. This is a single shared administrator credential suitable **only for a protected demo**, not an end-user identity provider or production RBAC. For public attendee registration a separate public registration flow with appropriate abuse protection would be required.

Example event payload:

```json
{"name":"Engineering Meetup","date":"2026-12-10T19:00","location":"Montreal","capacity":50}
```

Example registration payload:

```json
{"name":"Ada Lovelace","email":"ada@example.com"}
```

## Test and build

```bash
npm run check
npm test
npm run build
```

The GitHub Actions CI workflow also performs these checks and builds a container **on a GitHub-hosted runner**, so Docker Desktop is not needed on the developer's Mac. View the [Actions history](https://github.com/rsrPrabhu/EventPulse/actions). A committed workflow is not evidence of a successful run; verify its current status.

## Docker

```bash
docker build -t event-pulse:local .
docker run --rm -p 3001:3001 -e EVENTPULSE_ADMIN_TOKEN="$EVENTPULSE_ADMIN_TOKEN" event-pulse:local
```

The image builds the frontend separately, installs production dependencies in the runtime stage, runs as the unprivileged `node` user and checks `/api/health`. The JSON file in the image is **not durable** unless a writable persistent volume is mounted for `/app/data`. Never put secrets in `Dockerfile`, build args, or committed `.env` files. Set runtime secrets through the deployment environment.

## Verified implementation scope and limitations

| Area | Implementation | Limitations |
| --- | --- | --- |
| Foundation | Node 22 metadata, scripts, editor configuration, baseline checks | Depend on CI result for validated build |
| Frontend | React dashboard, forms, attendee list, search, filters, status/error feedback | No browser E2E tests yet |
| Backend | PostgreSQL adapter, normalized SQL schema, transactional capacity locking, uniqueness index and integration tests; optional JSON demo adapter | Managed Azure database deployment, backups and operational hardening still require separate work |
| Authentication | Shared admin bearer token and fail-closed API access | Not multi-user login, sessions, MFA, role-based permissions, or rate-limited public registration |
| Docker | Multi-stage build, non-root runtime, healthcheck and ignore rules; GitHub-runner build CI | Verify the Actions build; no paid Azure deployment requested or performed |

When `DATABASE_URL` is present, data is stored in PostgreSQL and database transactions support multiple application replicas. When absent, the JSON fallback supports only **one** process and can lose data on container restart without persistent storage. Provisioning or operating a managed Azure PostgreSQL service is a separate step requiring approval. The GitHub Actions integration uses an ephemeral PostgreSQL container.

## Future infrastructure milestones (separately planned)

GitHub Actions to Azure Container Registry, Terraform, AKS, Helm/Flux, Prometheus/Grafana dashboards and disaster recovery require separate integration and validation. Their presence in source control does not establish that Azure resources are deployed. Never run Terraform apply, create paid resources, or perform destructive/production changes without explicit approval.
