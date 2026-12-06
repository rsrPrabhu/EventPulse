# Local monitoring stack

This is the local observability foundation for the EventPulse application.

```text
EventPulse API /metrics → Prometheus → Grafana dashboard
```

## Start locally

From the project root:

```bash
docker compose -f monitoring/compose.yml up --build
```

Open:

- EventPulse API: `http://localhost:3101`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000` (first login: `admin` / `admin`)

Grafana has a provisioned Prometheus data source. In **Explore**, run queries such as:

```promql
notes_http_requests_total
rate(notes_http_requests_total[1m])
```

Stop the stack with `docker compose -f monitoring/compose.yml down`. Add `-v` only when you intentionally want to delete the local Grafana and Prometheus data volumes.

## Production mapping

For AKS, Prometheus can scrape the Kubernetes workload and Grafana can use Prometheus as a data source. Azure Monitor/Application Insights provides Azure-native logs, traces, and platform metrics. Datadog can collect metrics, logs, and traces through its agent and forward critical alerts to PagerDuty.
