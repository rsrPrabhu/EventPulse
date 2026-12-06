locals {
  name_prefix = "${var.project_name}-${var.environment}"

  common_tags = merge(var.tags, {
    environment = var.environment
  })
}

resource "random_string" "acr_suffix" {
  length  = 6
  special = false
  upper   = false
}

resource "random_string" "key_vault_suffix" {
  length  = 6
  special = false
  upper   = false
}

resource "random_string" "storage_suffix" {
  length  = 6
  special = false
  upper   = false
}

resource "random_string" "aks_suffix" {
  length  = 6
  special = false
  upper   = false
}

data "azurerm_client_config" "current" {}

module "resource_group" {
  source = "./modules/resource-group"

  name     = "rg-${local.name_prefix}"
  location = var.azure_region
  tags     = local.common_tags
}

module "network" {
  source = "./modules/network"

  name_prefix                              = local.name_prefix
  resource_group_name                      = module.resource_group.name
  location                                 = var.azure_region
  address_space                            = var.vnet_address_space
  aks_subnet_address_prefixes              = var.aks_subnet_address_prefixes
  private_endpoint_subnet_address_prefixes = var.private_endpoint_subnet_address_prefixes
  tags                                     = local.common_tags
}

module "container_registry" {
  source = "./modules/container-registry"

  name                = "acr${replace(local.name_prefix, "-", "")}${random_string.acr_suffix.result}"
  resource_group_name = module.resource_group.name
  location            = var.azure_region
  tags                = local.common_tags
}

module "workload_identity" {
  source = "./modules/managed-identity"

  name                = "id-${local.name_prefix}-event-pulse"
  resource_group_name = module.resource_group.name
  location            = var.azure_region
  tags                = local.common_tags
}

module "key_vault" {
  source = "./modules/key-vault"

  name                = "kv-${replace(local.name_prefix, "-", "")}-${random_string.key_vault_suffix.result}"
  resource_group_name = module.resource_group.name
  location            = var.azure_region
  tenant_id           = data.azurerm_client_config.current.tenant_id
  tags                = local.common_tags
}

module "storage" {
  source = "./modules/storage"

  name                = "st${replace(local.name_prefix, "-", "")}${random_string.storage_suffix.result}"
  resource_group_name = module.resource_group.name
  location            = var.azure_region
  tags                = local.common_tags
}

module "aks" {
  source = "./modules/aks"

  name                = "aks-${local.name_prefix}"
  dns_prefix          = "aks${replace(local.name_prefix, "-", "")}${random_string.aks_suffix.result}"
  resource_group_name = module.resource_group.name
  location            = var.azure_region
  subnet_id           = module.network.aks_subnet_id
  acr_id              = module.container_registry.id
  node_count          = var.aks_node_count
  vm_size             = var.aks_vm_size
  tags                = local.common_tags
}

module "github_actions_identity" {
  source = "./modules/github-actions-identity"

  name                = "id-${local.name_prefix}-github-actions"
  resource_group_name = module.resource_group.name
  location            = var.azure_region
  github_oidc_subject = var.github_oidc_subject
  acr_id              = module.container_registry.id
  tags                = local.common_tags
}
