output "id" {
  description = "Azure Container Registry ID."
  value       = azurerm_container_registry.this.id
}

output "login_server" {
  description = "Registry hostname used by Docker and AKS."
  value       = azurerm_container_registry.this.login_server
}
