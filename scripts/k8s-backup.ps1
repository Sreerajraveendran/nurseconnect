<#
.SYNOPSIS
  Back up the running cluster's data, in the format scripts/k8s-restore.ps1 reads.

  Writes to a new dated folder (default C:\Nurseconnect-backups\<yyyy-MM-dd-HHmm>):
    - <db>.archive.gz for portal, nc_jobs, nc_trust, nc_payments, nc_shifts
      (mongodump --gzip --archive, run inside mongo-0 with its root login, so no
      password appears on this PC's command lines)
    - object-data.tar.gz: the object store's /data directory (uploaded files)
    - counts.txt: documents per collection, to check a later restore against
  The cluster keeps running. Mongo logins are not included: a new cluster
  creates them from .env (init-users.js), and the restore keeps the existing ones.

  Restore with:  .\scripts\k8s-restore.ps1 -BackupDir <that folder>
.PARAMETER OutDir
  Folder to write. Must not exist yet.
#>
param([string]$OutDir = (Join-Path "C:\Nurseconnect-backups" (Get-Date -Format "yyyy-MM-dd-HHmm")))

$ErrorActionPreference = "Continue"
$context = "kind-nurseconnect"
$ns = "nurseconnect"
$dbs = "portal", "nc_jobs", "nc_trust", "nc_payments", "nc_shifts"

function Step($msg) { Write-Host "`n== $msg" -ForegroundColor Cyan }
function Check { if ($LASTEXITCODE -ne 0) { throw "command failed ($LASTEXITCODE)" } }

if (Test-Path $OutDir) { throw "$OutDir already exists: pick another -OutDir." }
foreach ($sts in "mongo", "objectstore") {
    $ready = kubectl --context $context -n $ns get statefulset $sts -o jsonpath="{.status.readyReplicas}" 2>$null
    if ("$ready" -ne "1") { throw "$sts is not running: start the cluster with .\scripts\k8s-up.ps1 first." }
}
New-Item -ItemType Directory -Force $OutDir | Out-Null

# kubectl cp reads "C:\..." as pod "C"; copy with paths relative to the folder.
# PowerShell 5.1 pipes are text, so files are copied with kubectl cp, never with >.
Push-Location $OutDir
$ok = $false
try {
    Step "MongoDB: dumping $($dbs -join ', ')"
    $dump = 'set -e; rm -rf /tmp/backup; mkdir -p /tmp/backup; for db in ' + ($dbs -join ' ') + '; do ' +
        'mongodump --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" ' +
        '--authenticationDatabase admin --db "$db" --gzip --archive="/tmp/backup/$db.archive.gz"; done'
    kubectl --context $context -n $ns exec mongo-0 -- sh -c $dump; Check
    foreach ($db in $dbs) {
        kubectl --context $context -n $ns cp "mongo-0:/tmp/backup/$db.archive.gz" "$db.archive.gz" 2>&1 |
            Where-Object { $_ -notmatch "Removing leading" }; Check
    }
    kubectl --context $context -n $ns exec mongo-0 -- rm -rf /tmp/backup | Out-Null

    Step "Counting documents"
    $count = 'for (const d of ["' + ($dbs -join '","') + '"]) { const x = db.getSiblingDB(d); ' +
        'print(d + ": " + x.getCollectionNames().sort().map(c => c + "=" + x.getCollection(c).countDocuments()).join(", ")) }'
    # The script goes in through stdin (PowerShell 5.1 mangles quotes in native
    # arguments); the root login is read inside the pod, from its environment.
    $count | kubectl --context $context -n $ns exec -i mongo-0 -- sh -c "cat > /tmp/count.js"; Check
    $counts = kubectl --context $context -n $ns exec mongo-0 -- sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --file /tmp/count.js; s=$?; rm -f /tmp/count.js; exit $s'; Check
    $counts | Set-Content -Path "counts.txt" -Encoding ascii
    $counts | ForEach-Object { "   $_" }

    Step "Object store: archiving /data"
    kubectl --context $context -n $ns exec objectstore-0 -- sh -c "tar -czf /tmp/object-data.tar.gz -C /data . && ls -l /tmp/object-data.tar.gz"; Check
    kubectl --context $context -n $ns cp "objectstore-0:/tmp/object-data.tar.gz" "object-data.tar.gz" 2>&1 |
        Where-Object { $_ -notmatch "Removing leading" }; Check
    kubectl --context $context -n $ns exec objectstore-0 -- rm -f /tmp/object-data.tar.gz | Out-Null

    foreach ($f in @($dbs | ForEach-Object { "$_.archive.gz" }) + "object-data.tar.gz") {
        if (-not (Test-Path $f) -or (Get-Item $f).Length -eq 0) { throw "$f is missing or empty" }
    }
    $ok = $true
} finally {
    Pop-Location
    if (-not $ok) { Write-Warning "Backup incomplete: $OutDir is not usable." }
}

Step "Backup done: $OutDir"
Get-ChildItem $OutDir | ForEach-Object { "   {0,-26} {1,10:N0} bytes" -f $_.Name, $_.Length }
Write-Host "`nRestore with: .\scripts\k8s-restore.ps1 -BackupDir $OutDir" -ForegroundColor Green
