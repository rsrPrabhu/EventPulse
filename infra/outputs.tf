output "resource_group_name" {
  description = "Name of the Terraform-managed Azure Resource Group."
  value       = module.resource_group.name
}

output "resource_group_id" {
  description = "ID of the Terraform-managed Azure Resource Group."
  value       = module.resource_group.id
}

output "vnet_id" {
  description = "ID of the Azure virtual network."
  value       = module.network.vnet_id
}

output "aks_subnet_id" {
  description = "ID of the subnet reserved for AKS."
  value       = module.network.aks_subnet_id
}

output "container_registry_login_server" {
  description = "ACR login server used when pushing and pulling application images."
  value       = module.container_registry.login_server
}

output "workload_identity_client_id" {
  description = "Client ID of the managed identity intended for AKS workloads."
  value       = module.workload_identity.client_id
}

output "key_vault_uri" {
  description = "Key Vault URI used by applications and secret tooling."
  value       = module.key_vault.vault_uri
}

output "storage_account_name" {
  description = "Storage Account name for application data and backups."
  value       = module.storage.name
}

output "aks_name" {
  description = "Name of the AKS cluster."
  value       = module.aks.name
}

output "aks_oidc_issuer_url" {
  description = "OIDC issuer URL used for Azure workload identity federation."
  value       = module.aks.oidc_issuer_url
}

output "github_actions_client_id" {
  description = "Client ID of the GitHub Actions Azure identity. Store this as a GitHub Actions secret."
  value       = module.github_actions_identity.client_id
}
