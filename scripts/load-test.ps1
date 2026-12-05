<#
.SYNOPSIS
  Load-test the cluster with k6 and show whether the autoscalers worked.

  Runs tests/load/autoscale.js (5 minutes, up to 30 virtual users) against the
  local gateway, records the autoscalers (gateway, identity, jobs) every 10 s,
  waits for the load to drop and the pods to scale back, then prints:
    - k6's summary (errors, response times, thresholds)
    - a timeline of replicas and CPU per autoscaler
    - each autoscaler's highest replica count and whether it returned to 1
    - pod restarts and OOM kills during the run
  The full recording is saved in logs\ (git-ignored).

  Needs: the cluster running (scripts\k8s-up.ps1), k6 (winget install k6), and
  K6_EMAIL / K6_PASSWORD in .env for a test nurse account.

  Watch it live in Argo CD: .\scripts\argocd-ui.ps1 -> http://argocd.localhost:8091
  -> nurseconnect: pods appear and disappear under each ReplicaSet.
.PARAMETER BaseUrl
  Where to send the load. Default: the local gateway. Not the public Funnel
  address: that would test the internet link and use Tailscale's relay.
.PARAMETER CooldownMinutes
  How long to keep watching after the load ends (scale-down waits 2 minutes of
  low CPU, plus metrics delay). Default 4.
#>
param([string]$BaseUrl = "http://localhost:5000", [int]$CooldownMinutes = 4)
$ErrorActionPreference = "Continue"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$context = "kind-nurseconnect"
$ns = "nurseconnect"
$scaled = "gateway", "identity", "jobs"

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

# Restart count and OOM kills per pod of the app.
function Get-PodState {
    $json = kubectl --context $context -n $ns get pods -o json 2>$null | Out-String
    $state = @{}
    if (-not $json) { return $state }
    foreach ($p in ($json | ConvertFrom-Json).items) {
        $restarts = 0; $oom = $false
        foreach ($c in @($p.status.containerStatuses)) {
            if (-not $c) { continue }
            $restarts += [int]$c.restartCount
            if ($c.lastState.terminated.reason -eq "OOMKilled") { $oom = $true }
        }
        $state[$p.metadata.name] = @{ Restarts = $restarts; OOM = $oom }
    }
    return $state
}

# ------------------------------------------------------------------ checks
$k6 = (Get-Command k6 -ErrorAction SilentlyContinue).Source
if (-not $k6) {
    $exe = Join-Path $env:ProgramFiles "k6\k6.exe"
    if (Test-Path $exe) { $k6 = $exe }
}
if (-not $k6) { throw "k6 is not installed. Install it with: winget install k6   (then open a new terminal)" }

$e = Read-DotEnv (Join-Path $root ".env")
if (-not $e["K6_EMAIL"] -or -not $e["K6_PASSWORD"]) {
    throw "Add K6_EMAIL and K6_PASSWORD (a test nurse account you created in the app) to .env."
}

kubectl --context $context -n $ns get hpa *> $null
if ($LASTEXITCODE -ne 0) { throw "The cluster is not running, or has no autoscalers yet. Start it with .\scripts\k8s-up.ps1." }
foreach ($h in $scaled) {
    kubectl --context $context -n $ns get hpa $h *> $null
    if ($LASTEXITCODE -ne 0) { throw "Autoscaler '$h' not found: the cluster runs manifests from before autoscaling (merge to main, then wait for Argo CD)." }
}
kubectl --context $context top pods -n $ns *> $null
if ($LASTEXITCODE -ne 0) {
    throw "metrics-server has no data yet (kubectl top pods fails): run .\scripts\k8s-up.ps1, wait a minute, then try again."
}
try { $null = Invoke-WebRequest "$BaseUrl/gateway/healthz" -UseBasicParsing -TimeoutSec 10 }
catch { throw "The gateway does not answer at $BaseUrl." }

# --------------------------------------------------------------- recorder
$logs = Join-Path $root "logs"
New-Item -ItemType Directory -Force $logs | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$csv = Join-Path $logs "load-test-$stamp.csv"
$before = Get-PodState

$recorder = Start-Job -ArgumentList $context, $ns, $csv -ScriptBlock {
    param($context, $ns, $csv)
    Set-Content -Path $csv -Value "time,hpa,current,desired,cpu" -Encoding ascii
    while ($true) {
        $json = kubectl --context $context -n $ns get hpa -o json 2>$null | Out-String
        if ($json) {
            $now = Get-Date -Format "HH:mm:ss"
            foreach ($h in ($json | ConvertFrom-Json).items) {
                $m = @($h.status.currentMetrics | Where-Object { $_.resource.name -eq "cpu" })[0]
                $cpu = if ($m) { $m.resource.current.averageUtilization } else { "" }
                Add-Content -Path $csv -Value ("{0},{1},{2},{3},{4}" -f $now, $h.metadata.name,
                    $h.status.currentReplicas, $h.status.desiredReplicas, $cpu) -Encoding ascii
            }
        }
        Start-Sleep -Seconds 10
    }
}

# --------------------------------------------------------------------- run
Write-Host "`n== Load test: 5 minutes, up to 30 users, against $BaseUrl" -ForegroundColor Cyan
Write-Host "   Watch live: .\scripts\argocd-ui.ps1 -> http://argocd.localhost:8091 -> nurseconnect"
Write-Host "   or: kubectl -n nurseconnect get hpa -w`n"
# Credentials go through the environment, not the command line (which other
# programs on this PC can read).
$env:K6_EMAIL = $e["K6_EMAIL"]; $env:K6_PASSWORD = $e["K6_PASSWORD"]; $env:BASE_URL = $BaseUrl
try {
    & $k6 run (Join-Path $root "tests\load\autoscale.js")
    $k6Exit = $LASTEXITCODE
} finally {
    Remove-Item Env:K6_EMAIL, Env:K6_PASSWORD, Env:BASE_URL -ErrorAction SilentlyContinue
}

Write-Host "`n== Load finished; watching scale-down for $CooldownMinutes minutes" -ForegroundColor Cyan
$end = (Get-Date).AddMinutes($CooldownMinutes)
while ((Get-Date) -lt $end) {
    $line = kubectl --context $context -n $ns get hpa --no-headers 2>$null |
        ForEach-Object { $f = $_ -split '\s+'; "$($f[0])=$($f[-2])" }
    Write-Host ("   {0}  {1}" -f (Get-Date -Format "HH:mm:ss"), ($line -join "  "))
    Start-Sleep -Seconds 20
}
Stop-Job $recorder; Remove-Job $recorder -Force
$after = Get-PodState

# ------------------------------------------------------------------ report
$rows = @(Import-Csv $csv)
Write-Host "`n== Timeline (replicas and CPU % of request; target 60%)" -ForegroundColor Cyan
$rows | Group-Object time | ForEach-Object {
    $cells = $_.Group | Sort-Object hpa | ForEach-Object { "{0,-9} {1} ({2,3}%)" -f $_.hpa, $_.current, $_.cpu }
    Write-Host ("   {0}  {1}" -f $_.Name, ($cells -join "   "))
}

Write-Host "`n== Result" -ForegroundColor Cyan
$allGood = $true
foreach ($h in $scaled) {
    $mine = @($rows | Where-Object hpa -eq $h)
    if (-not $mine.Count) { Write-Host "   $h : no data"; $allGood = $false; continue }
    $max = ($mine | ForEach-Object { [int]$_.current } | Measure-Object -Maximum).Maximum
    $last = [int]$mine[-1].current
    $up = $max -gt 1; $down = $last -eq 1
    if (-not ($up -and $down)) { $allGood = $false }
    $verdict = if ($up -and $down) { "OK: scaled up and back" } elseif ($up) { "scaled up, not back to 1 yet (try -CooldownMinutes 6)" } else { "did not scale up (CPU stayed under the target)" }
    Write-Host ("   {0,-9} highest {1}, now {2}   {3}" -f $h, $max, $last, $verdict)
}

$problems = @()
foreach ($pod in $after.Keys) {
    $was = if ($before.ContainsKey($pod)) { $before[$pod].Restarts } else { 0 }
    if ($after[$pod].Restarts -gt $was) { $problems += "$pod restarted $($after[$pod].Restarts - $was)x" }
    $oomBefore = $before.ContainsKey($pod) -and $before[$pod].OOM
    if ($after[$pod].OOM -and -not $oomBefore) { $problems += "$pod was OOM-killed (memory limit)" }
}
if ($problems.Count) { $problems | ForEach-Object { Write-Host "   ! $_" -ForegroundColor Yellow } }
else { Write-Host "   No pod restarts or OOM kills during the test." }

$k6Verdict = if ($k6Exit -eq 0) { "passed" } else { "FAILED (exit $k6Exit; see k6's summary above)" }
Write-Host "   k6 thresholds: $k6Verdict"
Write-Host "   Recording: $csv"
if ($allGood -and $k6Exit -eq 0 -and -not $problems.Count) {
    Write-Host "`nAutoscaling works." -ForegroundColor Green
} else {
    Write-Host "`nSee the notes above." -ForegroundColor Yellow
}
