variable "name" {
  description = "Globally unique lowercase Storage Account name."
  type        = string
}

variable "resource_group_name" {
  description = "Resource Group that owns the Storage Account."
  type        = string
}

variable "location" {
  description = "Azure region in which to create the Storage Account."
  type        = string
}

variable "tags" {
  description = "Resource tags."
  type        = map(string)
  default     = {}
}
