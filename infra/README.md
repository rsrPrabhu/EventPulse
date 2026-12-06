# Azure Terraform foundation

This folder is the Infrastructure as Code starting point for the EventPulse application. It currently defines reusable Azure Resource Group, network, Azure Container Registry, managed identity, Key Vault, Storage Account, and AKS modules.

No Azure resources are created by `terraform init`, `terraform fmt`, or `terraform validate`. Azure resources are created only by an authenticated `terraform apply`.

## Structure

```text
infra/
├── versions.tf                 Terraform and provider version constraints
├── providers.tf                Azure provider configuration
├── variables.tf                Input variables
├── main.tf                     Root module composition
├── outputs.tf                  Values returned after apply
└── modules/
    ├── resource-group/         Reusable Resource Group module
    ├── network/                VNet and subnet module
    ├── container-registry/     Azure Container Registry module
    ├── managed-identity/       User-assigned managed identity module
    ├── key-vault/              Key Vault module
    ├── storage/                Azure Storage Account module
    ├── aks/                    Azure Kubernetes Service module
    └── github-actions-identity/ GitHub OIDC + ACR push module
```

## Local learning commands

```bash
cd infra
terraform init -backend-config=backend.hcl
terraform fmt -recursive
terraform validate
```

`terraform init` downloads the Azure provider. `terraform fmt` formats HCL. `terraform validate` checks the configuration without authenticating to Azure or creating resources.

## Applying later

When an Azure subscription is available, copy the example values and authenticate before planning:

```bash
cp terraform.tfvars.example terraform.tfvars
az login
terraform plan -var="subscription_id=$(az account show --query id --output tsv)"
```

Review the plan carefully before running `terraform apply`.
