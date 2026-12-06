variable "name" {
  description = "AKS cluster name."
  type        = string
}

variable "dns_prefix" {
  description = "Unique DNS prefix for the AKS cluster."
  type        = string
}

variable "resource_group_name" {
  description = "Resource Group that owns the AKS cluster."
  type        = string
}

variable "location" {
  description = "Azure region in which to create AKS."
  type        = string
}

variable "subnet_id" {
  description = "Subnet ID for AKS nodes."
  type        = string
}

variable "acr_id" {
  description = "Azure Container Registry ID that AKS nodes may pull from."
  type        = string
}

variable "node_count" {
  description = "Initial system node count."
  type        = number
}

variable "vm_size" {
  description = "Azure VM size for system nodes."
  type        = string
}

variable "tags" {
  description = "Resource tags."
  type        = map(string)
  default     = {}
}
