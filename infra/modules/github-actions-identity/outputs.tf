output "client_id" {
  description = "Client ID used by azure/login in GitHub Actions."
  value       = azurerm_user_assigned_identity.this.client_id
}

output "principal_id" {
  description = "Principal ID granted AcrPush."
  value       = azurerm_user_assigned_identity.this.principal_id
}
