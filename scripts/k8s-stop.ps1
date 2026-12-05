<#
.SYNOPSIS
  Pause the NurseConnect kind cluster: stops its node container. Nothing is
  deleted - pods, images and the Mongo/RabbitMQ/object-store data all stay.
  Resume with scripts/k8s-up.ps1.

  Quitting Docker Desktop has the same effect. Do NOT turn Kubernetes off in
  Docker Desktop's settings for this: that is Docker Desktop's own cluster, not
  this one.
#>
$ErrorActionPreference = "Continue"
# Never leave the API published while the backend is going down.
try { & (Join-Path $PSScriptRoot "public-down.ps1") -Quiet } catch { Write-Warning $_ }
$node = "nurseconnect-control-plane"
$state = docker inspect -f "{{.State.Running}}" $node 2>$null
if ($LASTEXITCODE -ne 0) { "Cluster 'nurseconnect' does not exist. Create it with scripts\k8s-up.ps1."; exit 1 }
if ($state -ne "true") { "Already stopped."; exit 0 }
# Up to 60 s for a clean shutdown (Mongo flushes its data files).
docker stop -t 60 $node | Out-Null
if ($LASTEXITCODE -ne 0) { throw "docker stop failed ($LASTEXITCODE)" }
"Stopped. Start again with .\scripts\k8s-up.ps1"
