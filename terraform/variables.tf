variable "project_name" {
  description = "Base name applied to all AWS resources"
  type        = string
  default     = "cicd-platform"
}

variable "environment" {
  description = "Target deployment environment (dev, staging, prod)"
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "environment must be one of: dev, staging, prod."
  }
}

variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "ap-south-1"
}

variable "github_repo" {
  description = "GitHub repository in org/repo format allowed to assume the OIDC deploy role"
  type        = string
  default     = "Naman-sethia/enterprise-cicd-cloud-platform"
}

variable "container_port" {
  description = "Container port exposed by the API service"
  type        = number
  default     = 8080
}

variable "desired_count" {
  description = "Number of ECS Fargate tasks to maintain"
  type        = number
  default     = 2
}
