# EventPulse

EventPulse is a demo event operations application with a React dashboard, an Express API, single-process JSON persistence, bearer-token administrator protection, and a multi-stage Docker image.

## What the application does

- Administrators can create events with dates, locations and seating limits.
- Administrators can register attendees and mark them checked in.
- Concurrent registrations are serialized within one server process, capacity is enforced, and email addresses are unique per event (case-insensitive).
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
| Backend | Express routes, input validation, duplicate/capacity guards, queued atomic JSON writes | **No SQL or managed database**; safe only for one application process |
| Authentication | Shared admin bearer token and fail-closed API access | Not multi-user login, sessions, MFA, role-based permissions, or rate-limited public registration |
| Docker | Multi-stage build, non-root runtime, healthcheck and ignore rules; GitHub-runner build CI | Verify the Actions build; no paid Azure deployment requested or performed |

Storage is single-process JSON, **not a production database**. Deploy only one running replica sharing that data file. Multiple replicas, shared/cloud persistence, backups and managed SQL remain future work. A container restart without persistent storage can lose attendee data.

## Future infrastructure milestones (separately planned)

GitHub Actions to Azure Container Registry, Terraform, AKS, Helm/Flux, Prometheus/Grafana dashboards and disaster recovery require separate integration and validation. Their presence in source control does not establish that Azure resources are deployed. Never run Terraform apply, create paid resources, or perform destructive/production changes without explicit approval.
