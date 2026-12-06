variable "name" {
  description = "Managed identity name."
  type        = string
}

variable "resource_group_name" {
  description = "Resource Group that owns the managed identity."
  type        = string
}

variable "location" {
  description = "Azure region in which to create the managed identity."
  type        = string
}

variable "tags" {
  description = "Resource tags."
  type        = map(string)
  default     = {}
}
