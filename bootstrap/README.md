# Terraform state backend bootstrap

This separate Terraform configuration creates the Azure Storage Account and Blob container used by the main `infra/` configuration's remote state.

It is separate because a Terraform backend must exist before the main infrastructure can store its state in it.

## What it creates

- Resource Group: `rg-eventpulse-tfstate-dev`
- Storage Account: a globally unique `sttfstate...` name
- Private Blob container: `tfstate`
- `Storage Blob Data Contributor` role assignment for the signed-in Terraform user

## Commands

```bash
terraform init
terraform fmt
terraform validate
terraform plan -var="subscription_id=$(az account show --query id --output tsv)"
```

Run `terraform apply` only after reviewing the plan. This creates a small billed Azure Storage resource.

After apply, copy the output values into `../infra/backend.hcl` using `../infra/backend.hcl.example`, then initialize the main configuration with:

```bash
cd ../infra
terraform init -backend-config=backend.hcl
```

The AzureRM backend uses Microsoft Entra authentication and Azure Blob's native state locking. Do not store access keys in this repository.
