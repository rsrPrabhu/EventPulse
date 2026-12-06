variable "name" {
  description = "Globally unique, alphanumeric name for the Azure Container Registry."
  type        = string
}

variable "resource_group_name" {
  description = "Resource Group that owns the registry."
  type        = string
}

variable "location" {
  description = "Azure region in which to create the registry."
  type        = string
}

variable "tags" {
  description = "Resource tags."
  type        = map(string)
  default     = {}
}
