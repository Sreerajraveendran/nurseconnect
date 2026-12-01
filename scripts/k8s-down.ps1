<#
.SYNOPSIS
  Delete the NurseConnect kind cluster. Everything in it is removed, including
  the Mongo, RabbitMQ and object-store data (it lives inside the node container).
  To pause instead, use scripts/k8s-stop.ps1.
#>
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$kind = Join-Path $root ".tools\kind.exe"
if (-not (Test-Path $kind)) { $kind = "kind" }

$answer = Read-Host "Delete the kind cluster 'nurseconnect' and ALL its data? Type 'nurseconnect' to confirm"
if ($answer -ne "nurseconnect") { "Cancelled."; exit 1 }
& $kind delete cluster --name nurseconnect
