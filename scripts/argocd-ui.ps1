<#
.SYNOPSIS
  Open Argo CD's web UI at http://argocd.localhost:8091 (also http://localhost:8091).

  The cluster runs Argo CD in core mode, without its UI server: the full
  install next to the app did not fit in the Docker VM. This runs the same UI
  on Windows instead (`argocd admin dashboard`), talking to the cluster with
  your kubectl access. No login is needed, it uses Windows memory only while
  it runs, and it listens on this machine only. Stop it with Ctrl+C.

  Needs .tools\argocd.exe (v3.6.2, kept out of Git); if it is missing, this
  prints how to download and verify it.
#>
$ErrorActionPreference = "Continue"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$exe = Join-Path $root ".tools\argocd.exe"
$version = "v3.6.2"
$context = "kind-nurseconnect"

if (-not (Test-Path $exe)) {
    Write-Host "Argo CD's command-line tool is missing: $exe" -ForegroundColor Yellow
    Write-Host "Download it from Argo CD's GitHub release and check its checksum (must print True):"
    Write-Host @"

  `$base = "https://github.com/argoproj/argo-cd/releases/download/$version"
  Invoke-WebRequest "`$base/argocd-windows-amd64.exe" -OutFile .tools\argocd.exe -UseBasicParsing
  `$expected = ((Invoke-WebRequest "`$base/cli_checksums.txt" -UseBasicParsing).Content -split "``n" |
      Where-Object { `$_ -match 'argocd-windows-amd64\.exe' }).Split(' ')[0]
  (Get-FileHash .tools\argocd.exe -Algorithm SHA256).Hash.ToLower() -eq `$expected

"@
    Write-Host "Run that in $root, then start this script again."
    exit 1
}

kubectl --context $context -n argocd get application nurseconnect *> $null
if ($LASTEXITCODE -ne 0) {
    throw "Argo CD is not running in the cluster (or the cluster is stopped). Start it with .\scripts\k8s-up.ps1."
}

Write-Host "Argo CD UI: http://argocd.localhost:8091   (Ctrl+C to stop)" -ForegroundColor Green
& $exe admin dashboard --kube-context $context --namespace argocd --port 8091
