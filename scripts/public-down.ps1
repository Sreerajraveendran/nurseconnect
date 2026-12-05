<#
.SYNOPSIS
  Stop publishing the NurseConnect API on the internet (undoes public-up.ps1).
  The cluster keeps running for local use (http://localhost:5173).
  scripts\k8s-stop.ps1 calls this too, so a stopped backend is never left published.
.PARAMETER Quiet
  Print nothing when there is nothing to stop (used by k8s-stop.ps1).
#>
param([switch]$Quiet)
$ErrorActionPreference = "Continue"

$ts = (Get-Command tailscale -ErrorAction SilentlyContinue).Source
if (-not $ts) {
    $exe = Join-Path $env:ProgramFiles "Tailscale\tailscale.exe"
    if (Test-Path $exe) { $ts = $exe }
}
if (-not $ts) {
    if (-not $Quiet) { "Tailscale is not installed: nothing is published." }
    exit 0
}

$before = & $ts funnel status 2>$null | Out-String
$wasOn = ($before -match "(?i)funnel on")
# Turn it off whether or not the status text was recognised: failing closed is
# the point of this script. "Nothing to turn off" is not an error here.
& $ts funnel --https=443 off *> $null
$after = & $ts funnel status 2>$null | Out-String
if ($after -match "(?i)funnel on") { throw "Funnel is still on. Run: tailscale funnel reset" }
if ($wasOn) { "Funnel is off: the API is no longer reachable from the internet." }
elseif (-not $Quiet) { "The API is not published (Funnel is off)." }
