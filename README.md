# Enterprise CI/CD & Cloud Deployment Automation Platform

End-to-end **DevSecOps & AWS cloud deployment pipeline** automating testing, secret scanning, SAST, container CVE scanning, artifact versioning, and zero-downtime rolling deployments across `dev`, `staging`, and `prod` environments.

---

## Architecture

```mermaid
flowchart LR
    Dev["git push / PR"] --> GHA["GitHub Actions"]
    GHA --> Test["Jest + Supertest + npm audit"]
    GHA --> Sec["Gitleaks + Semgrep + SonarQube"]
    Test --> Build["Multi-stage Docker Build (non-root)"]
    Sec --> Build
    Build --> Trivy["Trivy CVE Scan + Terraform Validate"]
    Trivy --> OIDC["AWS OIDC (Least-Privilege Role)"]
    OIDC --> ECR["Amazon ECR (scan-on-push)"]
    ECR --> ECS["Amazon ECS Fargate (100/200 Rolling + Rollback)"]
    Trivy --> Nexus["Nexus Repository (Versioned Artifacts)"]
    ECS --> CW["CloudWatch Logs + /metrics"]
```

---

## Key Engineering Highlights

- **Hardened Multi-Stage Container:** `node:20-alpine`, production-only dependencies, non-root `appuser`, `read_only` root filesystem, `no-new-privileges`, built-in `HEALTHCHECK`.
- **Shift-Left DevSecOps Gates:**
  - **Gitleaks** catches accidentally committed secrets/tokens.
  - **Semgrep** (OWASP Top 10 + Node.js/JS rules) + optional **SonarQube Quality Gate**.
  - **Trivy** fails the build on fixable `CRITICAL` / `HIGH` OS & library CVEs.
  - **Terraform** syntax/format validation in CI.
- **Zero Static AWS Keys:** Uses **GitHub Actions OIDC** (`aws-actions/configure-aws-credentials`) to assume environment-scoped IAM roles.
- **Least-Privilege IAM:** Separate `ecs_execution`, `ecs_task`, and `github_deploy` roles scoped strictly to the target ECR repo, CloudWatch log group, and `PassRole` targets.
- **Zero-Downtime Deployments:** ECS Fargate rolling update (`minimum_healthy_percent = 100`, `maximum_percent = 200`) with automatic **deployment circuit breaker rollback**.
- **Observability:** Sample microservice exposes `/health`, `/ready`, `/api/info`, and Prometheus-format `/metrics`.

---

## Project Structure

```text
devops-cicd-platform/
├── .github/workflows/ci-cd.yml    # Full multi-environment CI/CD + DevSecOps workflow
├── app/                           # Sample Node.js/Express microservice + Jest tests
│   ├── src/
│   │   ├── app.js                 # Helmet-hardened REST API + health/ready/metrics
│   │   ├── index.js               # Graceful SIGTERM/SIGINT server shutdown
│   │   └── metrics.js             # Prometheus text-format metrics collector
│   ├── tests/app.test.js          # Supertest integration test suite
│   └── package.json
├── ecs/task-definition.json       # Parameterized ECS Fargate task definition
├── terraform/                     # AWS IaC (VPC, ECR, ECS, CloudWatch, OIDC IAM)
│   ├── versions.tf
│   ├── variables.tf
│   ├── main.tf
│   ├── iam-least-privilege.tf
│   └── outputs.tf
├── scripts/
│   ├── publish-artifact.ps1       # Package & print Nexus upload command
│   └── verify-local.ps1           # Local JSON + lint + test check
├── Dockerfile                     # Multi-stage non-root image
├── docker-compose.yml             # Local API + optional SonarQube/Nexus profiles
└── sonar-project.properties       # SonarQube scanner configuration
```

---

## Quick Start (Local)

### 1. Run Lint & Tests
```powershell
cd devops-cicd-platform\app
npm install
npm run lint
npm test
```

### 2. Run Full Local Verification Script
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify-local.ps1
```

### 3. Run Containerized (with Docker Desktop)
```powershell
docker compose up --build
# Test endpoints:
#   http://localhost:8080/health
#   http://localhost:8080/ready
#   http://localhost:8080/api/info
#   http://localhost:8080/metrics
```

Optional local **SonarQube** (`:9000`) and **Nexus** (`:8081`):
```powershell
docker compose --profile quality up -d
```

### 4. Validate Terraform (without touching AWS)
```powershell
cd terraform
terraform fmt -check -recursive
terraform init -backend=false
terraform validate
```

---

## Enabling Live AWS Deployments (Optional)
Create GitHub Environments (`dev`, `staging`, `prod`) and set:
- Variable `ENABLE_AWS_DEPLOY=true`
- Secret `AWS_DEPLOY_ROLE_ARN` (from `terraform output github_deploy_role_arn`)
- Optional SonarQube/Nexus: set variables `ENABLE_SONARQUBE=true` / `ENABLE_NEXUS=true` and secrets `SONAR_HOST_URL`, `SONAR_TOKEN`, `NEXUS_URL`, `NEXUS_USER`, `NEXUS_PASSWORD`

---

## Interview Talking Points (Be Ready to Explain)
1. **Why OIDC instead of IAM Access Keys?** Short-lived STS credentials scoped strictly to a repo/environment; zero rotated secrets sitting in GitHub.
2. **Why `minimum_healthy_percent=100` & `maximum_percent=200`?** ECS launches healthy replacement tasks *before* draining old tasks — zero downtime, and the circuit breaker rolls back automatically if health checks fail.
3. **Why multi-stage Docker build + non-root user?** Keeps build tools/devDependencies out of the runtime image (smaller attack surface) and limits blast radius if the container is compromised.
