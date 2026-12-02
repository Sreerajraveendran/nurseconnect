<#
.SYNOPSIS
  Restore backups into the kind cluster (after scripts/k8s-up.ps1 has the stack
  running). Two formats, detected from the files in -BackupDir:

  - Raw volume copies (mongo-data-mongo-0.tar, objectstore-data-objectstore-0.tar):
    the data directories of an earlier cluster, e.g. copied with
    `docker cp nurseconnect-control-plane:/var/local-path-provisioner/<pvc>/. - > x.tar`
    from a stopped node. Exact copies, including the Mongo logins.
  - Logical backups (the compose era): <db>.archive.gz from mongodump (portal,
    nc_jobs, nc_trust, nc_payments, nc_shifts), restored with --drop as root;
    object-data.tar.gz, the SeaweedFS data directory.

  RabbitMQ is not restored: queues are re-declared by the services and hold no
  lasting data. Redis has no persistence by design. Afterwards the app pods are
  restarted (identity re-reads blocked accounts). If Argo CD manages the app,
  its auto-sync is paused meanwhile, so self-heal does not restart a data store
  while its files are being replaced.

  REPLACES the current Mongo and object-store data in the cluster.
.PARAMETER BackupDir
  Folder with the backups (default C:\Nurseconnect-backups).
.PARAMETER Force
  Skip the confirmation prompt.
#>
param([string]$BackupDir = "C:\Nurseconnect-backups", [switch]$Force)

$ErrorActionPreference = "Continue"
$context = "kind-nurseconnect"
$ns = "nurseconnect"
$dbs = "portal", "nc_jobs", "nc_trust", "nc_payments", "nc_shifts"
$services = "identity", "jobs", "payments", "trust", "shifts", "realtime"

function Step($msg) { Write-Host "`n== $msg" -ForegroundColor Cyan }
function Check { if ($LASTEXITCODE -ne 0) { throw "command failed ($LASTEXITCODE)" } }
# kubectl is called directly: a PowerShell function would swallow the "--" before exec commands.
function Has([string]$file) { Test-Path (Join-Path $BackupDir $file) }

# ------------------------------------------------------- what to restore
$mongoRaw = Has "mongo-data-mongo-0.tar"
$objectRaw = Has "objectstore-data-objectstore-0.tar"
if (-not $mongoRaw) {
    foreach ($db in $dbs) { if (-not (Has "$db.archive.gz")) { throw "No Mongo backup in ${BackupDir}: need mongo-data-mongo-0.tar or $db.archive.gz" } }
}
if (-not $objectRaw -and -not (Has "object-data.tar.gz")) {
    throw "No object-store backup in ${BackupDir}: need objectstore-data-objectstore-0.tar or object-data.tar.gz"
}
Write-Host "Mongo:        $(if ($mongoRaw) { 'raw volume copy' } else { 'mongodump archives' })"
Write-Host "Object store: $(if ($objectRaw) { 'raw volume copy' } else { 'object-data.tar.gz' })"
if (-not $Force) {
    $answer = Read-Host "Replace the cluster's Mongo and object-store data with the backups in $BackupDir? (yes/no)"
    if ($answer -ne "yes") { "Cancelled."; exit 1 }
}

# Replaces a StatefulSet's volume with the contents of a tar file: scale it to
# 0, extract into the volume from a helper pod, scale back to 1.
function Restore-Volume([string]$statefulset, [string]$claim, [string]$file) {
    Step "${statefulset}: replacing its volume with $file"
    kubectl --context $context -n $ns scale statefulset $statefulset --replicas=0 | Out-Null; Check
    kubectl --context $context -n $ns wait --for=delete "pod/$statefulset-0" --timeout=180s 2>$null | Out-Null
    $pod = "$statefulset-restore"
    # busybox is already in the node (the services' init containers use it).
    @"
apiVersion: v1
kind: Pod
metadata:
  name: $pod
  namespace: $ns
spec:
  restartPolicy: Never
  containers:
    - name: restore
      image: busybox:1.37.0
      imagePullPolicy: IfNotPresent
      command: ["sleep", "3600"]
      volumeMounts:
        - name: data
          mountPath: /data
  volumes:
    - name: data
      persistentVolumeClaim:
        claimName: $claim
"@ | kubectl --context $context apply -f - | Out-Null; Check
    try {
        kubectl --context $context -n $ns wait --for=condition=Ready "pod/$pod" --timeout=180s | Out-Null; Check
        kubectl --context $context -n $ns cp $file "${ns}/${pod}:/tmp/$file"; Check
        $unpack = if ($file -like "*.gz") { "tar -xzf" } else { "tar -xf" }
        # Running as root, so tar keeps the files' owners (Mongo runs as uid 999).
        kubectl --context $context -n $ns exec $pod -- sh -c "find /data -mindepth 1 -delete && $unpack /tmp/$file -C /data && echo restored: `$(ls /data | wc -l) entries"; Check
    } finally {
        kubectl --context $context -n $ns delete pod $pod --wait=true --ignore-not-found | Out-Null
        kubectl --context $context -n $ns scale statefulset $statefulset --replicas=1 | Out-Null
    }
    kubectl --context $context -n $ns rollout status statefulset/$statefulset --timeout=600s; Check
}

# With Argo CD managing the app, self-heal would scale a data store back up
# while its files are being replaced. Pause automated sync for the restore; the
# finally block below turns it back on.
$argoPaused = $false
kubectl --context $context -n argocd get application nurseconnect *> $null
if ($LASTEXITCODE -eq 0) {
    Step "Pausing Argo CD auto-sync during the restore"
    kubectl --context $context -n argocd patch application nurseconnect --type merge `
        -p '{\"spec\":{\"syncPolicy\":{\"automated\":null}}}' | Out-Null; Check
    $argoPaused = $true
}

# kubectl cp reads "C:\..." as pod "C"; copy with paths relative to the folder.
Push-Location $BackupDir
try {
    # ----------------------------------------------------------- MongoDB
    if ($mongoRaw) {
        Restore-Volume "mongo" "mongo-data-mongo-0" "mongo-data-mongo-0.tar"
    } else {
        Step "MongoDB: restoring $($dbs -join ', ')"
        kubectl --context $context -n $ns rollout status statefulset/mongo --timeout=300s; Check
        # The root credentials stay inside the pod (its env), never on a command line.
        $script = @(
            'set -e'
            'for db in ' + ($dbs -join ' ') + '; do'
            '  echo "-- $db"'
            '  mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" \'
            '    --authenticationDatabase admin --gzip --archive=/tmp/restore/$db.archive.gz --drop'
            'done'
            'rm -rf /tmp/restore'
        ) -join "`n"
        $tmp = [IO.Path]::GetTempFileName()
        [IO.File]::WriteAllText($tmp, $script + "`n", (New-Object Text.UTF8Encoding $false))
        kubectl --context $context -n $ns exec mongo-0 -- mkdir -p /tmp/restore; Check
        foreach ($db in $dbs) { kubectl --context $context -n $ns cp "$db.archive.gz" "${ns}/mongo-0:/tmp/restore/$db.archive.gz"; Check }
        Push-Location (Split-Path $tmp)
        kubectl --context $context -n $ns cp (Split-Path $tmp -Leaf) "${ns}/mongo-0:/tmp/restore/restore.sh"; $cpExit = $LASTEXITCODE
        Pop-Location
        Remove-Item $tmp -Force
        if ($cpExit -ne 0) { throw "copying the restore script failed" }
        kubectl --context $context -n $ns exec mongo-0 -- sh /tmp/restore/restore.sh; Check
    }

    # ------------------------------------------------------ object store
    $objectFile = if ($objectRaw) { "objectstore-data-objectstore-0.tar" } else { "object-data.tar.gz" }
    Restore-Volume "objectstore" "objectstore-data-objectstore-0" $objectFile
} finally {
    Pop-Location
    if ($argoPaused) {
        Step "Resuming Argo CD auto-sync"
        # Re-applying the Application restores its syncPolicy (prune, self-heal, retry).
        kubectl --context $context apply -f (Join-Path $PSScriptRoot "..\deploy\argocd\application.yaml") | Out-Null
        if ($LASTEXITCODE -ne 0) { Write-Warning "Could not resume auto-sync: run kubectl apply -f deploy\argocd\application.yaml" }
    }
}

# One service at a time: restarting all six at once is a load spike the node
# does not always survive.
Step "Restarting the app pods, one at a time"
foreach ($d in $services) {
    kubectl --context $context -n $ns rollout restart deployment/$d | Out-Null; Check
    kubectl --context $context -n $ns rollout status deployment/$d --timeout=300s; Check
}
Step "Restore done"
