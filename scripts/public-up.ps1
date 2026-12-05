<#
.SYNOPSIS
  Put the NurseConnect API on the internet while this laptop runs it.

  Publishes only the gateway (http://127.0.0.1:5000) through Tailscale Funnel
  at a fixed address, https://<this-pc>.<tailnet>.ts.net, with HTTPS. Nothing
  else on this laptop is reachable: Mongo, RabbitMQ, Redis, the object store
  and the services stay inside the cluster, and no router port is opened.
  The frontend is hosted separately (a Cloudflare Worker) and calls this address.

  Before publishing it checks that the cluster is safe to expose:
    - the services run with NODE_ENV=production (their rate limits are on)
    - JWT_SECRET in .env is at least 32 characters
    - the gateway and the identity service answer
  and warns about a live Stripe key or a missing PUBLIC_WEB_URL.

  Stop publishing with scripts\public-down.ps1 (scripts\k8s-stop.ps1 does it too).
#>
$ErrorActionPreference = "Continue"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$context = "kind-nurseconnect"
$ns = "nurseconnect"

function Find-Tailscale {
    $cmd = Get-Command tailscale -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $exe = Join-Path $env:ProgramFiles "Tailscale\tailscale.exe"
    if (Test-Path $exe) { return $exe }
    return $null
}

function Read-DotEnv([string]$path) {
    $vars = @{}
    foreach ($line in Get-Content $path) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
            $value = $Matches[2].Trim()
            if ($value -match '^"(.*)"$' -or $value -match "^'(.*)'$") { $value = $Matches[1] }
            $vars[$Matches[1]] = $value
        }
    }
    return $vars
}

function Test-Url([string]$url) {
    try { (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 10).StatusCode -eq 200 } catch { $false }
}

# ------------------------------------------------------------- Tailscale
$ts = Find-Tailscale
if (-not $ts) {
    throw "Tailscale is not installed. Install it from https://tailscale.com/download/windows, log in, then run this again."
}
$status = & $ts status --json 2>$null | Out-String | ConvertFrom-Json
if (-not $status -or $status.BackendState -ne "Running") {
    throw "Tailscale is not logged in or not running. Open Tailscale and log in, then run this again."
}
$publicHost = "$($status.Self.DNSName)".TrimEnd(".")
if (-not $publicHost) { throw "Could not read this PC's Tailscale name (tailscale status)." }
$publicApi = "https://$publicHost"

# ----------------------------------------------------------- safety checks
$envFile = Join-Path $root ".env"
if (-not (Test-Path $envFile)) { throw ".env not found." }
$e = Read-DotEnv $envFile

if ("$($e['JWT_SECRET'])".Length -lt 32) {
    throw "JWT_SECRET in .env is shorter than 32 characters: anyone could guess login tokens. Set a long random value, run .\scripts\k8s-up.ps1, then try again."
}
if ("$($e['STRIPE_SECRET_KEY'])" -like "sk_live_*") {
    Write-Warning "STRIPE_SECRET_KEY is a LIVE key: real money can move. A public demo should use test keys (sk_test_...)."
}

$nodeEnv = kubectl --context $context -n $ns get configmap nurseconnect-config -o "jsonpath={.data.NODE_ENV}" 2>$null
if ($LASTEXITCODE -ne 0) { throw "The cluster is not running. Start it with .\scripts\k8s-up.ps1 first." }
if ($nodeEnv -ne "production") {
    throw "NODE_ENV in the cluster is '$nodeEnv', not 'production': the services' rate limits are off. Not publishing."
}

$publicWeb = "$($e['PUBLIC_WEB_URL'])".TrimEnd("/")
if (-not $publicWeb) {
    Write-Warning ("PUBLIC_WEB_URL is not set in .env: the API will refuse the hosted frontend (CORS). " +
        "Add PUBLIC_WEB_URL=https://nurseconnect.<account>.workers.dev to .env and run .\scripts\k8s-up.ps1.")
} else {
    $b64 = kubectl --context $context -n $ns get secret nurseconnect-secrets -o "jsonpath={.data.CORS_ORIGINS}" 2>$null
    $cors = if ($b64) { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64)) } else { "" }
    if ($cors -notlike "*$publicWeb*") {
        Write-Warning "The cluster does not allow $publicWeb yet (CORS). Run .\scripts\k8s-up.ps1 once to apply PUBLIC_WEB_URL from .env."
    }
}

if (-not (Test-Url "http://127.0.0.1:5000/gateway/healthz")) {
    throw "The gateway does not answer on http://127.0.0.1:5000. Start the cluster with .\scripts\k8s-up.ps1."
}
if (-not (Test-Url "http://127.0.0.1:5000/healthz")) {
    throw "The gateway answers but the identity service does not (http://127.0.0.1:5000/healthz). Wait for the pods to be ready: kubectl -n nurseconnect get pods"
}

# --------------------------------------------------------------- publish
Write-Host "Publishing the API through Tailscale Funnel..." -ForegroundColor Cyan
Write-Host "(The first time, Tailscale may print a link to allow Funnel for this PC: open it, approve, and this continues.)"
& $ts funnel --bg 5000
if ($LASTEXITCODE -ne 0) { throw "tailscale funnel failed ($LASTEXITCODE)." }

Write-Host ""
Write-Host "Public API: $publicApi   (health: $publicApi/gateway/healthz)" -ForegroundColor Green
if ($publicWeb) { Write-Host "Website:    $publicWeb" -ForegroundColor Green }
Write-Host "The hosted frontend must be built with VITE_BASE_URL=$publicApi (Cloudflare: the Worker > Settings > Build > Variables and secrets)."
Write-Host "Stop publishing: .\scripts\public-down.ps1" -ForegroundColor Yellow
