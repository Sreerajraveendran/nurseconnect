<#
.SYNOPSIS
  Restore backups into the kind cluster (after scripts/k8s-up.ps1 has the stack
  running): the compose-era backups, or a backup of the cluster itself in the
  same format. If Argo CD manages the app, its auto-sync is paused meanwhile.

  - MongoDB: mongorestore of <db>.archive.gz (portal, nc_jobs, nc_trust,
    nc_payments, nc_shifts) with --drop, as the root user. The per-service
    logins are already created by init-users.js on the fresh volume.
  - Object store: object-data.tar.gz is the SeaweedFS data directory of the
    compose volume (same image version); it replaces the PVC contents.
  - RabbitMQ is not restored: queues are re-declared by the services and hold
    no lasting data. Redis has no persistence by design.
  Afterwards the app pods are restarted (identity re-reads blocked accounts).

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

function Step($msg) { Write-Host "`n== $msg" -ForegroundColor Cyan }
function Check { if ($LASTEXITCODE -ne 0) { throw "command failed ($LASTEXITCODE)" } }
# kubectl is called directly: a PowerShell function would swallow the "--" before exec commands.

foreach ($f in @($dbs | ForEach-Object { "$_.archive.gz" }) + "object-data.tar.gz") {
    if (-not (Test-Path (Join-Path $BackupDir $f))) { throw "Missing backup file: $(Join-Path $BackupDir $f)" }
}
if (-not $Force) {
    $answer = Read-Host "Replace the cluster's Mongo and object-store data with the backups in $BackupDir? (yes/no)"
    if ($answer -ne "yes") { "Cancelled."; exit 1 }
}

# With Argo CD managing the app, self-heal would scale the object store back up
# while its data is being replaced. Pause automated sync for the restore; the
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

    # ------------------------------------------------------ object store
    Step "Object store: replacing the SeaweedFS data with object-data.tar.gz"
    kubectl --context $context -n $ns scale statefulset objectstore --replicas=0 | Out-Null; Check
    kubectl --context $context -n $ns wait --for=delete pod/objectstore-0 --timeout=120s 2>$null | Out-Null
    # A helper pod on the same volume (same image, so no extra download).
    @"
apiVersion: v1
kind: Pod
metadata:
  name: objectstore-restore
  namespace: $ns
spec:
  restartPolicy: Never
  containers:
    - name: restore
      image: chrislusf/seaweedfs:4.53
      imagePullPolicy: IfNotPresent
      command: ["sleep", "3600"]
      volumeMounts:
        - name: data
          mountPath: /data
  volumes:
    - name: data
      persistentVolumeClaim:
        claimName: objectstore-data-objectstore-0
"@ | kubectl --context $context apply -f - | Out-Null; Check
    try {
        kubectl --context $context -n $ns wait --for=condition=Ready pod/objectstore-restore --timeout=120s | Out-Null; Check
        kubectl --context $context -n $ns cp "object-data.tar.gz" "${ns}/objectstore-restore:/tmp/object-data.tar.gz"; Check
        kubectl --context $context -n $ns exec objectstore-restore -- sh -c 'find /data -mindepth 1 -delete && tar -xzf /tmp/object-data.tar.gz -C /data && ls /data'; Check
    } finally {
        kubectl --context $context -n $ns delete pod objectstore-restore --wait=true --ignore-not-found | Out-Null
        kubectl --context $context -n $ns scale statefulset objectstore --replicas=1 | Out-Null
    }
    kubectl --context $context -n $ns rollout status statefulset/objectstore --timeout=300s; Check
} finally {
    Pop-Location
    if ($argoPaused) {
        Step "Resuming Argo CD auto-sync"
        # Re-applying the Application restores its syncPolicy (prune, self-heal, retry).
        kubectl --context $context apply -f (Join-Path $PSScriptRoot "..\deploy\argocd\application.yaml") | Out-Null
        if ($LASTEXITCODE -ne 0) { Write-Warning "Could not resume auto-sync: run kubectl apply -f deploy\argocd\application.yaml" }
    }
}

Step "Restarting the app pods"
kubectl --context $context -n $ns rollout restart deployment identity jobs payments trust shifts realtime | Out-Null; Check
foreach ($d in "identity", "jobs", "payments", "trust", "shifts", "realtime") {
    kubectl --context $context -n $ns rollout status deployment/$d --timeout=300s; Check
}
Step "Restore done"
