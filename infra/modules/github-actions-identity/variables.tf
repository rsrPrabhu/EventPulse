variable "name" {
  description = "Name of the user-assigned identity used by GitHub Actions."
  type        = string
}

variable "resource_group_name" {
  description = "Resource Group that owns the identity."
  type        = string
}

variable "location" {
  description = "Azure region for the identity."
  type        = string
}

variable "github_oidc_subject" {
  description = "Exact immutable GitHub Actions OIDC subject allowed to authenticate."
  type        = string
}

variable "acr_id" {
  description = "ACR resource ID that GitHub Actions may push to."
  type        = string
}

variable "tags" {
  description = "Resource tags."
  type        = map(string)
  default     = {}
}
