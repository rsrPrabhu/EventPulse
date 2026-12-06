# GitHub Actions

`workflows/ci.yml` is the safe continuous-integration workflow for this project.

On every push or pull request to `main`, it:

1. Initializes Terraform without an Azure backend.
2. Checks Terraform formatting and validates the Terraform configuration.
3. Builds the EventPulse application Docker image.

It does **not** authenticate to Azure, run `terraform apply`, push an image, or deploy to Kubernetes. Those production actions will be added later with protected environments and Azure credentials.
