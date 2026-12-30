param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("dev", "staging", "prod")]
    [string]$Environment,

    [Parameter(Mandatory = $true)]
    [string]$Version,

    [string]$NexusUrl = $env:NEXUS_URL
)

if (-not $NexusUrl) {
    Write-Error "Set -NexusUrl or the NEXUS_URL environment variable."
    exit 1
}

$artifactName = "cicd-platform-api-$Environment-$Version.tar.gz"
$outPath = Join-Path $PSScriptRoot "..\dist\$artifactName"
New-Item -ItemType Directory -Force -Path (Split-Path $outPath) | Out-Null

Write-Host "Packaging $artifactName ..."
tar -czf $outPath -C (Join-Path $PSScriptRoot "..") app/src app/package.json ecs/task-definition.json

Write-Host "Artifact ready at $outPath"
Write-Host "Upload command (set NEXUS_USER and NEXUS_PASSWORD):"
Write-Host "  curl.exe --fail -u `"`$env:NEXUS_USER:`$env:NEXUS_PASSWORD`" --upload-file `"$outPath`" `"$NexusUrl/repository/app-releases/$Environment/$artifactName`""
