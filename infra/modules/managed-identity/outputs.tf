output "id" {
  description = "Managed identity resource ID."
  value       = azurerm_user_assigned_identity.this.id
}

output "client_id" {
  description = "Application client ID for workload identity configuration."
  value       = azurerm_user_assigned_identity.this.client_id
}

output "principal_id" {
  description = "Microsoft Entra object ID used in role assignments."
  value       = azurerm_user_assigned_identity.this.principal_id
}
