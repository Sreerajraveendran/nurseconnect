<#
.SYNOPSIS
  Create or resume the NurseConnect kind cluster and deploy the stack.

  First run: creates the kind cluster "nurseconnect" (deploy/k8s/kind-config.yaml),
  builds the 7 images, loads them into the node, creates the Secrets from .env and
  applies deploy/k8s/overlays/local.
  Later runs (e.g. after scripts/k8s-stop.ps1 or a Docker Desktop restart): starts
  the stopped node, repairs what a restart can break, and waits until every pod is
  ready. Data in the PVCs is kept. Images are only rebuilt with -Build.

  Web: http://localhost:5173    API gateway: http://localhost:5000

.PARAMETER Build
  Rebuild and reload the images (after a code change). Pods are restarted.
.PARAMETER GitOps
  Install Argo CD with its web UI (deploy/argocd/install, trimmed as in MiniCloud;
  http://argocd.localhost:8091, user admin) and hand the
  app to it (deploy/argocd/application.yaml): it deploys deploy/k8s/overlays/gitops
  from GitHub main, with the images GitHub Actions builds and pushes to GHCR.
  Once Argo CD manages the app, later runs without -GitOps leave deploying to it
  and do not build local images.
.PARAMETER Monitoring
  Turn on Prometheus and Grafana (deploy/k8s/monitoring, deployed by Argo CD from
  GitHub main; needs -GitOps once before). Grafana: http://grafana.localhost:8092.
  Stays on across later runs until -NoMonitoring.
.PARAMETER NoMonitoring
  Turn monitoring off and remove it (~280 MB back for the app).
#>
param([switch]$Build, [switch]$GitOps, [switch]$Monitoring, [switch]$NoMonitoring)
if ($Monitoring -and $NoMonitoring) { throw "Use either -Monitoring or -NoMonitoring, not both." }

# docker/kind write progress to stderr, which Windows PowerShell 5.1 turns into
# terminating errors under "Stop". Failures are caught by exit code (Check).
$ErrorActionPreference = "Continue"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$kind = Join-Path $root ".tools\kind.exe"
if (-not (Test-Path $kind)) { $kind = "kind" }
$cluster = "nurseconnect"
$node = "$cluster-control-plane"
$context = "kind-$cluster"
$ns = "nurseconnect"
$overlay = Join-Path $root "deploy\k8s\overlays\local"
$services = @("identity", "jobs", "payments", "trust", "shifts", "realtime")
$argoVersion = "v3.6.2"

function Step($msg) { Write-Host "`n== $msg" -ForegroundColor Cyan }
function Check { if ($LASTEXITCODE -ne 0) { throw "command failed ($LASTEXITCODE)" } }
function Kc { kubectl --context $context @args }

function Wait-ApiServer([int]$seconds = 180) {
    $deadline = (Get-Date).AddSeconds($seconds)
    do {
        Kc get --raw=/readyz *> $null
        if ($LASTEXITCODE -eq 0) { return }
        Start-Sleep -Seconds 3
    } until ((Get-Date) -gt $deadline)
    throw "The Kubernetes API did not become ready in $seconds s."
}

# Docker can give the node container a new IP after a restart. kind updates the
# API server address but not the kubelet's kubeconfig, which keeps the old IP:
# the node goes NotReady. Point the kubelet at the node's hostname instead
# (in the API server certificate, resolved by /etc/hosts to the current IP).
function Repair-Kubelet {
    $server = docker exec $node grep "server:" /etc/kubernetes/kubelet.conf 2>$null
    if ($server -match "https://(\d+\.\d+\.\d+\.\d+):6443") {
        $current = docker inspect -f "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" $node
        if ($Matches[1] -ne $current) {
            Write-Warning "The kubelet uses old IP $($Matches[1]) (node is now $current): repointing it to $node."
            docker exec $node sed -i "s#server: https://[0-9.]*:6443#server: https://${node}:6443#" /etc/kubernetes/kubelet.conf; Check
            docker exec $node systemctl restart kubelet; Check
        }
    }
}

# With one control-plane node there is only one controller-manager and scheduler,
# so leader election only adds a failure mode: on a busy laptop the lease renewal
# times out and both crash-loop. The kubelet restarts them when the manifest changes.
function Disable-LeaderElection {
    foreach ($c in "kube-controller-manager", "kube-scheduler") {
        $m = "/etc/kubernetes/manifests/$c.yaml"
        docker exec $node grep -q -- "--leader-elect=true" $m 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Turning off leader election for $c (single node)."
            docker exec $node sh -c "sed 's/--leader-elect=true/--leader-elect=false/' $m > /etc/kubernetes/$c.yaml.new && mv /etc/kubernetes/$c.yaml.new $m"; Check
        }
    }
}

# Reads KEY=VALUE lines like docker compose does (comments and blanks skipped,
# one pair of surrounding quotes removed).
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

function Write-Utf8NoBom([string]$path, [string]$text) {
    [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false))
}

function Get-SecretValue([string]$name, [string]$key) {
    $json = Kc -n $ns get secret $name -o json 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $json) { return $null }
    $b64 = (($json | Out-String | ConvertFrom-Json).data).$key
    if (-not $b64) { return $null }
    return [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64))
}

# Builds nurseconnect-secrets and seaweedfs-s3-config from .env. Returns $true
# when the content changed (running pods must restart to see envFrom changes).
function Sync-Secrets {
    $envFile = Join-Path $root ".env"
    if (-not (Test-Path $envFile)) { throw ".env not found. Copy .env.docker.example to .env and fill it in." }
    $e = Read-DotEnv $envFile

    $required = "JWT_SECRET", "INTERNAL_API_TOKEN", "EMAIL_USER", "EMAIL_PASS", "STRIPE_SECRET_KEY",
        "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "MONGO_ROOT_PASSWORD",
        "MONGO_IDENTITY_PASSWORD", "MONGO_JOBS_PASSWORD", "MONGO_TRUST_PASSWORD",
        "MONGO_PAYMENTS_PASSWORD", "MONGO_SHIFTS_PASSWORD"
    $missing = @($required | Where-Object { -not $e[$_] })
    if ($missing.Count) { throw ".env is missing: $($missing -join ', ')" }

    # .env has no RabbitMQ password (compose uses its built-in default). Keep the
    # one already in the cluster: the broker's data volume was created with it.
    $rabbitUser = if ($e["RABBITMQ_USER"]) { $e["RABBITMQ_USER"] } else { "nurseconnect" }
    $rabbitPass = $e["RABBITMQ_PASSWORD"]
    if (-not $rabbitPass) { $rabbitPass = Get-SecretValue "nurseconnect-secrets" "RABBITMQ_PASSWORD" }
    if (-not $rabbitPass) {
        $rabbitPass = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
    }

    $mongo = "mongo.$ns.svc.cluster.local:27017"
    function Uri($user, $pwVar, $db) { "mongodb://${user}:$([uri]::EscapeDataString($e[$pwVar]))@$mongo/$db" }

    $s = [ordered]@{}
    foreach ($k in "JWT_SECRET", "INTERNAL_API_TOKEN", "EMAIL_USER", "EMAIL_PASS", "NUMVERIFY_ACCESS_KEY",
        "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY",
        "ADMIN_NAME", "ADMIN_EMAIL", "ADMIN_PASSWORD",
        "MONGO_ROOT_PASSWORD", "MONGO_IDENTITY_PASSWORD", "MONGO_JOBS_PASSWORD",
        "MONGO_TRUST_PASSWORD", "MONGO_PAYMENTS_PASSWORD", "MONGO_SHIFTS_PASSWORD") {
        if ($e.ContainsKey($k)) { $s[$k] = $e[$k] }
    }
    $s["MONGO_ROOT_USER"] = if ($e["MONGO_ROOT_USER"]) { $e["MONGO_ROOT_USER"] } else { "admin" }
    $s["MONGODB_IDENTITY_URI"] = Uri "identity" "MONGO_IDENTITY_PASSWORD" "portal"
    $s["MONGODB_JOBS_URI"] = Uri "jobs" "MONGO_JOBS_PASSWORD" "nc_jobs"
    $s["MONGODB_TRUST_URI"] = Uri "trust" "MONGO_TRUST_PASSWORD" "nc_trust"
    $s["MONGODB_PAYMENTS_URI"] = Uri "payments" "MONGO_PAYMENTS_PASSWORD" "nc_payments"
    $s["MONGODB_SHIFTS_URI"] = Uri "shifts" "MONGO_SHIFTS_PASSWORD" "nc_shifts"
    $s["RABBITMQ_USER"] = $rabbitUser
    $s["RABBITMQ_PASSWORD"] = $rabbitPass
    $s["RABBITMQ_URL"] = "amqp://${rabbitUser}:$([uri]::EscapeDataString($rabbitPass))@rabbitmq.$ns.svc.cluster.local:5672"

    $envText = ($s.Keys | ForEach-Object { "$_=$($s[$_])" }) -join "`n"
    $s3Json = '{"identities":[{"name":"nurseconnect","credentials":[{"accessKey":"' + $e["S3_ACCESS_KEY_ID"] +
        '","secretKey":"' + $e["S3_SECRET_ACCESS_KEY"] + '"}],"actions":["Admin","Read","Write","List","Tagging"]}]}'
    $sha = [Security.Cryptography.SHA256]::Create()
    $hash = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($envText + $s3Json)) | ForEach-Object { $_.ToString("x2") })
    $previous = Kc -n $ns get secret nurseconnect-secrets -o "jsonpath={.metadata.annotations.nurseconnect/env-hash}" 2>$null

    # Temp files (never in the repo), deleted right after use.
    $tmpEnv = [IO.Path]::GetTempFileName(); $tmpS3 = [IO.Path]::GetTempFileName()
    try {
        Write-Utf8NoBom $tmpEnv $envText
        Write-Utf8NoBom $tmpS3 $s3Json
        Kc -n $ns create secret generic nurseconnect-secrets --from-env-file=$tmpEnv --dry-run=client -o yaml |
            kubectl --context $context apply -f - | Out-Null; Check
        Kc -n $ns annotate secret nurseconnect-secrets "nurseconnect/env-hash=$hash" --overwrite | Out-Null; Check
        Kc -n $ns create secret generic seaweedfs-s3-config --from-file=s3.json=$tmpS3 --dry-run=client -o yaml |
            kubectl --context $context apply -f - | Out-Null; Check
    } finally {
        Remove-Item $tmpEnv, $tmpS3 -Force -ErrorAction SilentlyContinue
    }
    return ($previous -and $previous -ne $hash)
}

# Pulls with the host's Docker and loads into the node any image the node does
# not have yet. Pulling inside the node is slower and, with several large
# images at once on a busy node, fails or starves the Docker VM.
function Import-Images([string[]]$images) {
    $have = docker exec $node crictl images 2>$null | Out-String
    $missing = @($images | Where-Object {
        $name, $tag = $_ -split ':(?=[^:/]+$)'
        $have -notmatch ("(?m)^(docker\.io/library/)?" + [regex]::Escape($name) + "\s+" + [regex]::Escape($tag) + "\s")
    })
    foreach ($img in $missing) {
        Write-Host "-- pulling $img"
        for ($try = 1; $try -le 3; $try++) {
            docker pull -q $img | Out-Null
            if ($LASTEXITCODE -eq 0) { break }
            Write-Warning "pull failed (attempt $try of 3)"; Start-Sleep -Seconds 10
        }
        Check
    }
    # One at a time: importing several large images at once saturated the node
    # (load average ~30 on 6 CPUs) and made DNS and the API time out.
    foreach ($img in $missing) {
        Write-Host "-- loading $img into the node"
        & $kind load docker-image $img --name $cluster *> $null
        if ($LASTEXITCODE -ne 0) {
            # kind cannot import multi-platform images from Docker Desktop's
            # image store ("content digest ... not found"). Let the node pull
            # that image itself, still one at a time.
            Write-Host "   kind load failed (multi-platform image); pulling it inside the node instead"
            docker exec $node crictl pull $img | Out-Null; Check
        }
    }
}

# The images of the app version that Git main deploys (the tag CI wrote into
# overlays/gitops), so the first sync does not pull them inside the node.
function Get-GitOpsImages {
    git -C $root fetch -q origin main 2>$null
    $text = git -C $root show origin/main:deploy/k8s/overlays/gitops/kustomization.yaml 2>$null | Out-String
    if (-not $text) { return @() }
    $names = [regex]::Matches($text, '(?m)^\s+newName:\s*(\S+)') | ForEach-Object { $_.Groups[1].Value }
    $tags = [regex]::Matches($text, '(?m)^\s+newTag:\s*"?([^"\s]+)') | ForEach-Object { $_.Groups[1].Value }
    if ($tags -contains "pending-first-ci-build") { return @() }
    $images = @()
    for ($i = 0; $i -lt $names.Count; $i++) { $images += "$($names[$i]):$($tags[$i])" }
    return $images
}

# Argo CD as in MiniCloud: the full install with its web UI, trimmed (no Dex,
# notifications or ApplicationSets) - see deploy/argocd/install.
function Install-ArgoCD {
    Step "Installing Argo CD $argoVersion (web UI on http://argocd.localhost:8091)"
    $rendered = Kc kustomize (Join-Path $root "deploy\argocd\install") | Out-String
    if ($LASTEXITCODE -ne 0 -or -not $rendered) { throw "could not render deploy/argocd/install" }
    # Dex is scaled to 0, so its image is not needed.
    $images = @([regex]::Matches($rendered, '(?m)^\s+image:\s*(\S+)') | ForEach-Object { $_.Groups[1].Value } |
        Sort-Object -Unique | Where-Object { $_ -notmatch '/dex:' })
    Import-Images $images
    # Server-side apply: Argo CD's CRDs are too large for client-side apply.
    $rendered | kubectl --context $context apply --server-side --force-conflicts -f - | Out-Null; Check
    foreach ($d in "argocd-redis", "argocd-repo-server", "argocd-server") {
        Kc -n argocd rollout status deployment/$d --timeout=300s; Check
    }
    Kc -n argocd rollout status statefulset/argocd-application-controller --timeout=300s; Check
}

# Grafana's admin password, kept out of Git like the app's secrets: from
# GRAFANA_ADMIN_PASSWORD in .env, added there (random) the first time.
function Sync-GrafanaSecret {
    $envFile = Join-Path $root ".env"
    $pw = (Read-DotEnv $envFile)["GRAFANA_ADMIN_PASSWORD"]
    if (-not $pw) {
        $pw = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
        # Start on a new line even if the file doesn't end with one.
        $lead = if ((Get-Content -Raw $envFile) -match "\n$") { "" } else { "`n" }
        [IO.File]::AppendAllText($envFile, "${lead}GRAFANA_ADMIN_PASSWORD=$pw`n", (New-Object Text.UTF8Encoding $false))
        Write-Host "Added a random GRAFANA_ADMIN_PASSWORD to .env."
    }
    Kc get namespace monitoring *> $null
    if ($LASTEXITCODE -ne 0) { Kc create namespace monitoring | Out-Null; Check }
    Kc -n monitoring create secret generic grafana-admin --from-literal=password=$pw --dry-run=client -o yaml |
        kubectl --context $context apply -f - | Out-Null; Check
}

function Test-ImagesLoaded {
    $list = docker exec $node crictl images 2>$null | Out-String
    foreach ($img in ($services + "web")) {
        if ($list -notmatch "nurseconnect-$img\s+local") { return $false }
    }
    return $true
}

# ---------------------------------------------------------------- Docker
Step "Checking Docker"
docker info *> $null
if ($LASTEXITCODE -ne 0) {
    $desktop = Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"
    if (-not (Test-Path $desktop)) { throw "Docker is not running and Docker Desktop was not found. Start Docker first." }
    Write-Host "Docker is not running: starting Docker Desktop and waiting (up to 3 minutes)..."
    Start-Process $desktop
    $deadline = (Get-Date).AddMinutes(3)
    do { Start-Sleep -Seconds 5; docker info *> $null } until ($LASTEXITCODE -eq 0 -or (Get-Date) -gt $deadline)
    if ($LASTEXITCODE -ne 0) { throw "Docker Desktop did not become ready in 3 minutes. Wait for 'Engine running', then run this again." }
}
Write-Host "Docker is running."

# Compose publishes the same ports (5000, 5173). Its containers and volumes stay.
Step "Stopping the docker compose stack (if running)"
docker compose -p nurseconnect stop *> $null

docker inspect desktop-control-plane *> $null
if ($LASTEXITCODE -eq 0) {
    Write-Warning ("Docker Desktop's own Kubernetes is enabled and uses memory alongside this cluster. " +
        "Turn it off in Docker Desktop > Settings > Kubernetes once this cluster works.")
}

# --------------------------------------------------------------- cluster
$created = $false
if (-not ((& $kind get clusters 2>$null) -contains $cluster)) {
    Step "Creating kind cluster '$cluster'"
    & $kind create cluster --config (Join-Path $root "deploy\k8s\kind-config.yaml") --wait 180s; Check
    $created = $true
} else {
    $state = docker inspect -f "{{.State.Running}}" $node 2>$null
    if ($state -ne "true") {
        Step "Starting the stopped node $node"
        docker start $node | Out-Null; Check
    }
}

Step "Waiting for the Kubernetes API"
Wait-ApiServer
Repair-Kubelet
Disable-LeaderElection
Kc wait node --all --for=condition=Ready --timeout=180s; Check
# Keep kind's two CoreDNS copies: with one, a busy moment makes DNS slow for
# every pod at once (seen as Argo CD failing to reach its repo-server). A
# second copy costs ~25 MB.
Kc -n kube-system scale deployment coredns --replicas=2 | Out-Null; Check
# The services' init containers (wait for Mongo/RabbitMQ) use busybox.
Import-Images @("busybox:1.37.0")

# Which overlay Argo CD deploys, if it manages the app: "overlays/gitops" means
# images come from GHCR (built by CI), so local builds are not used.
$argoPath = Kc -n argocd get application nurseconnect -o "jsonpath={.spec.source.path}" 2>$null
$argoManaged = ($LASTEXITCODE -eq 0 -and $argoPath)
$ciImages = ($GitOps -or ($argoManaged -and $argoPath -match "overlays/gitops"))

# ---------------------------------------------------------------- images
$reloaded = $false
if ($ciImages) {
    if ($Build) {
        Write-Warning ("Images come from CI now (GitHub Actions -> GHCR -> Argo CD): push your code to main " +
            "instead of -Build. Local images are only used with deploy/k8s/overlays/local.")
    }
    if ($GitOps -or $created) {
        Step "Loading the app images Git main deploys (from GHCR)"
        Import-Images (Get-GitOpsImages)
    }
} elseif ($Build -or $created -or -not (Test-ImagesLoaded)) {
    Step "Building images"
    $e = Read-DotEnv (Join-Path $root ".env")
    $viteBase = if ($e["VITE_BASE_URL"]) { $e["VITE_BASE_URL"] } else { "http://localhost:5000" }
    foreach ($svc in $services) {
        Write-Host "-- $svc"
        docker build -q -f (Join-Path $root "services\$svc\Dockerfile") -t "nurseconnect-${svc}:local" $root; Check
    }
    Write-Host "-- web (VITE_BASE_URL=$viteBase)"
    docker build -q -f (Join-Path $root "Frontend\Dockerfile") -t "nurseconnect-web:local" `
        --build-arg "VITE_BASE_URL=$viteBase" `
        --build-arg "VITE_STRIPE_PUBLISHABLE_KEY=$($e['VITE_STRIPE_PUBLISHABLE_KEY'])" $root; Check

    # The node runs containerd, not Docker: it can't see local images until loaded.
    Step "Loading images into the node"
    $images = @($services | ForEach-Object { "nurseconnect-${_}:local" }) + "nurseconnect-web:local"
    & $kind load docker-image @images --name $cluster; Check
    $reloaded = $true
}

# --------------------------------------------------------------- secrets
Step "Creating Secrets from .env (kept out of Git)"
Kc get namespace $ns *> $null
if ($LASTEXITCODE -ne 0) { Kc create namespace $ns | Out-Null; Check }
$secretsChanged = Sync-Secrets

# ---------------------------------------------------------------- deploy
if ($GitOps) {
    Install-ArgoCD
    Step "Handing NurseConnect to Argo CD (deploys deploy/k8s/overlays/gitops from GitHub main)"
    Kc apply -f (Join-Path $root "deploy\argocd\project.yaml") | Out-Null; Check
    Kc apply -f (Join-Path $root "deploy\argocd\application.yaml") | Out-Null; Check
    Kc -n argocd wait application/nurseconnect --for=jsonpath='{.status.sync.status}'=Synced --timeout=300s; Check
} elseif ($argoManaged) {
    # Argo CD owns the manifests: applying local files here would fight its
    # self-heal. Changes reach the cluster by merging them to main.
    Step "Deploy: managed by Argo CD (from GitHub main); local manifests are not applied"
} else {
    Step "Applying deploy/k8s/overlays/local"
    Kc apply -k $overlay | Out-Null; Check
}

# ------------------------------------------------------------ monitoring
Kc -n argocd get application nurseconnect-monitoring *> $null
$monitoringOn = ($LASTEXITCODE -eq 0)
if ($NoMonitoring -and $monitoringOn) {
    Step "Turning monitoring off"
    # The Application's finalizer deletes everything it deployed.
    Kc -n argocd delete application nurseconnect-monitoring --wait=true --timeout=180s | Out-Null; Check
    $monitoringOn = $false
} elseif ($Monitoring) {
    Kc -n argocd get application nurseconnect *> $null
    if ($LASTEXITCODE -ne 0) { throw "Monitoring is deployed by Argo CD: run with -GitOps first (or together)." }
    Step "Turning monitoring on (Prometheus, Grafana; deploy/k8s/monitoring from GitHub main)"
    Sync-GrafanaSecret
    $rendered = Kc kustomize (Join-Path $root "deploy\k8s\monitoring") | Out-String
    if ($LASTEXITCODE -ne 0) { throw "could not render deploy/k8s/monitoring" }
    Import-Images @([regex]::Matches($rendered, '(?m)^\s+image:\s*(\S+)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
    Kc apply -f (Join-Path $root "deploy\argocd\monitoring-project.yaml") | Out-Null; Check
    Kc apply -f (Join-Path $root "deploy\argocd\monitoring-app.yaml") | Out-Null; Check
    Kc -n argocd wait application/nurseconnect-monitoring --for=jsonpath='{.status.sync.status}'=Synced --timeout=600s; Check
    $monitoringOn = $true
} elseif ($monitoringOn) {
    Sync-GrafanaSecret
}

if (($reloaded -and -not $created) -or $secretsChanged) {
    # Same "local" tag with new content, or new env values: restart to pick them up.
    Write-Host "Restarting the app pods (new images or changed .env)."
    Kc -n $ns rollout restart deployment ($services + "gateway", "web") | Out-Null; Check
}

Step "Waiting for workloads (the first start of Mongo/RabbitMQ can take a few minutes)"
foreach ($st in "mongo", "rabbitmq", "objectstore") {
    Kc -n $ns rollout status statefulset/$st --timeout=600s; Check
}
foreach ($d in @("redis") + $services + "gateway", "web") {
    Kc -n $ns rollout status deployment/$d --timeout=300s; Check
}
if ($monitoringOn) {
    foreach ($d in "prometheus", "kube-state-metrics", "blackbox-exporter", "grafana") {
        Kc -n monitoring rollout status deployment/$d --timeout=600s; Check
    }
}

Step "Ready"
Kc -n $ns get pods
Write-Host "`nWeb:     http://localhost:5173" -ForegroundColor Green
Write-Host "Gateway: http://localhost:5000/gateway/healthz" -ForegroundColor Green
Write-Host "Pause:   .\scripts\k8s-stop.ps1   (keeps all data; this script resumes it)" -ForegroundColor Green
if ($GitOps -or $argoManaged) {
    Write-Host "Argo CD: http://argocd.localhost:8091   (user: admin)" -ForegroundColor Green
    Write-Host "Argo CD password (not printed, so it stays out of logs):"
    Write-Host '  $pw = kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath=''{.data.password}''; [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($pw))'
}
if ($monitoringOn) {
    Write-Host "Grafana: http://grafana.localhost:8092   (view without login; admin password: GRAFANA_ADMIN_PASSWORD in .env)" -ForegroundColor Green
}
