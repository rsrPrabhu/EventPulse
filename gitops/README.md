# Flux + Helm GitOps

This folder is the desired state of the AKS application.

`HelmRelease` tells Flux's Helm controller to render the local chart in
`helm/event-pulse` and install it into the `event-pulse` namespace. The deployed image
tag is deliberately in `clusters/dev/event-pulse-helmrelease.yaml`; a future CD
workflow changes that tag in Git, then Flux notices the commit and performs a
Kubernetes rolling update.

## Bootstrap Flux into the existing AKS cluster

Before starting, confirm the active context is AKS (not Docker Desktop):

```bash
kubectl config current-context
kubectl get nodes
```

Install the Flux CLI on macOS:

```bash
brew install fluxcd/tap/flux
flux --version
```

Create a GitHub fine-grained personal access token for the existing
`rsrPrabhu/NotesApp` repository. It needs repository permissions: **Contents:
Read and write**, **Metadata: Read-only**, and **Administration: Read-only**.
Do not commit or paste the token into the repository.

Then, from the project root, run the following commands. The bootstrap command
installs Flux in AKS, adds the `flux-system` manifests to this repository, and
configures Flux to continuously read `gitops/clusters/dev`.

```bash
export GITHUB_TOKEN='paste-your-token-here'

flux bootstrap github \
  --owner=rsrPrabhu \
  --repository=NotesApp \
  --branch=main \
  --path=gitops/clusters/dev \
  --personal

unset GITHUB_TOKEN
```

The bootstrap needs permission to write to GitHub and cluster-admin access to
AKS. It creates a deploy key by default; the token itself is only used during
bootstrap.

## Transfer from the manual deployment

The AKS application currently has a manually-created Deployment and Service
with the same names. Do this **after** the bootstrap command completes. It
causes a brief dev-environment interruption while Flux creates Helm-managed
replacements:

```bash
kubectl delete deployment event-pulse --namespace event-pulse
kubectl delete service event-pulse --namespace event-pulse

flux reconcile kustomization flux-system --with-source
flux get helmreleases --all-namespaces
kubectl get pods,service --namespace notes
```

When the `event-pulse` HelmRelease is `Ready`, open the external IP shown by the
Service. From then on, Git is the source of truth—do not use `kubectl apply`
for this application.
