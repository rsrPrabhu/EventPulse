# Local Kubernetes deployment

1. Enable Kubernetes in Docker Desktop and wait until it is running.
2. Build the image from the project root: `docker build -t event-pulse:latest .`
3. Apply the base: `kubectl apply -k k8s/base`
4. Wait for the rollout: `kubectl rollout status deployment/event-pulse -n event-pulse`
5. Open the application locally: `kubectl port-forward service/event-pulse 8080:80 -n event-pulse`

With port-forward running, visit `http://localhost:8080`.

Useful checks:

```bash
kubectl get pods -n notes
kubectl get service -n notes
kubectl logs deployment/event-pulse -n event-pulse
kubectl describe pod -n notes
```

This first local manifest deliberately has one replica because notes are stored in the container filesystem as JSON. We will add durable storage before scaling this workload.

## AKS smoke-test deployment

The `overlays/aks` Kustomize overlay replaces the local image name with the Azure Container Registry image. Build and push the initial image before applying it:

```bash
az acr login --name acrnotesdevkzht1x
docker buildx build --platform linux/amd64 --push -t acreventpulsedevj897ad.azurecr.io/event-pulse:v2 .
kubectl apply -k k8s/overlays/aks
kubectl rollout status deployment/event-pulse -n event-pulse
```

This is a smoke test. The later Flux + Helm GitOps workflow will reconcile this deployment from Git rather than applying it manually.

## Session affinity

By default, a Kubernetes Service can route each new user request or connection to any healthy Pod. Applications should therefore be **stateless**: store session and user data in shared services such as a database, Redis, or an identity provider rather than inside a Pod.

**Session affinity** (also called sticky sessions) keeps a user routed to the same Pod for a period of time. It can be configured through a Kubernetes Service or, more commonly, an Ingress cookie. Use it only when an application cannot yet be made stateless; it reduces flexibility during scaling, failures, and rolling updates.

An open WebSocket connection stays connected to one Pod until the connection ends, but a reconnection may reach a different Pod.
