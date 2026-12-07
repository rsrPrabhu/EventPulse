output "backend_resource_group_name" {
  value       = azurerm_resource_group.tfstate.name
  description = "Resource Group for the AzureRM Terraform backend."
}

output "backend_storage_account_name" {
  value       = azurerm_storage_account.tfstate.name
  description = "Storage Account for the AzureRM Terraform backend."
}

output "backend_container_name" {
  value       = azurerm_storage_container.tfstate.name
  description = "Blob container for Terraform state."
}

output "backend_state_key" {
  value       = "eventpulse-dev.terraform.tfstate"
  description = "State blob name for the main infrastructure configuration."
}
