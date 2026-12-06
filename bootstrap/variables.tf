variable "subscription_id" {
  description = "Azure subscription ID used for the Terraform state backend."
  type        = string
}

variable "location" {
  description = "Azure region for the backend resources."
  type        = string
  default     = "canadacentral"
}
