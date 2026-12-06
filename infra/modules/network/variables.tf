variable "name_prefix" {
  description = "Prefix used in network resource names."
  type        = string
}

variable "resource_group_name" {
  description = "Resource Group that owns the network."
  type        = string
}

variable "location" {
  description = "Azure region in which to create the network."
  type        = string
}

variable "address_space" {
  description = "CIDR ranges assigned to the VNet."
  type        = list(string)
}

variable "aks_subnet_address_prefixes" {
  description = "CIDR ranges for the AKS subnet."
  type        = list(string)
}

variable "private_endpoint_subnet_address_prefixes" {
  description = "CIDR ranges for the private-endpoint subnet."
  type        = list(string)
}

variable "tags" {
  description = "Resource tags."
  type        = map(string)
  default     = {}
}
