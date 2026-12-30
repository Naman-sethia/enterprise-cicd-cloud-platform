$ErrorActionPreference = "Stop"

Write-Host "=== 1. Verifying JSON config ==="
Get-Content "$PSScriptRoot\..\ecs\task-definition.json" -Raw | ConvertFrom-Json | Out-Null
Write-Host "ecs/task-definition.json is valid JSON."

Write-Host "=== 2. Running Node.js lint & tests ==="
Push-Location "$PSScriptRoot\..\app"
try {
    npm.cmd run lint
    npm.cmd test
} finally {
    Pop-Location
}

Write-Host "=== 3. Checking Docker availability ==="
if (Get-Command docker -ErrorAction SilentlyContinue) {
    Write-Host "Docker found. You can run: docker compose up --build"
} else {
    Write-Host "Docker not installed on this machine — skipped image build."
}

Write-Host "=== Local verification complete ==="
