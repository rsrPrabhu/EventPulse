# EventPulse

EventPulse is a small event-registration and check-in application designed to
exercise the complete DevOps delivery path: a React frontend, Node.js API,
Docker image, Kubernetes deployment, Helm chart, Flux GitOps, Azure
infrastructure, CI/CD, and Prometheus metrics.

## Features

- Create an event with a date, location, and capacity.
- Register attendees while enforcing capacity and one registration per email.
- Check attendees in from the event dashboard.
- Expose health at `/api/health` and Prometheus metrics at `/metrics`.

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal. The API runs on port `3001`; Vite
proxies `/api` requests to it.

For a production-style run:

```bash
npm run build
npm start
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness/readiness health response |
| `GET` | `/api/events` | List events and attendees |
| `POST` | `/api/events` | Create an event |
| `POST` | `/api/events/:id/register` | Register an attendee |
| `POST` | `/api/events/:eventId/attendees/:attendeeId/check-in` | Check an attendee in |
| `GET` | `/metrics` | Prometheus metrics |

The demo stores data in `data/events.json`. This deliberately keeps the app
small for infrastructure demonstrations; deploy it with one replica unless a
shared database or persistent volume is introduced.

## Delivery architecture

- `Dockerfile` builds a Node 22 production image and checks `/api/health`.
- `k8s/` provides direct Kubernetes manifests and an AKS overlay.
- `helm/event-pulse/` is the reusable deployment chart.
- `gitops/` contains the Flux `HelmRelease` that deploys the image.
- `.github/workflows/` validates Terraform, builds the image, pushes it to
  Azure Container Registry via OIDC, and updates the Flux image tag.
- `monitoring/` supplies Prometheus and Grafana local observability assets.

## Git hygiene

`.gitignore` excludes dependency folders, generated builds, local environment
files, Terraform state and local backend settings, logs, and generated project
output. The empty `data/events.json` seed file is intentionally tracked.
