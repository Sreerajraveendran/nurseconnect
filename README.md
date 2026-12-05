# NurseConnect

A job portal connecting nurses with hospitals and recruiters: job postings and
applications, shift attendance, Stripe payments and payouts, experience
certificates, reviews and complaints, plus an admin console.

The backend is a set of microservices behind one gateway (see
[Microservices](#microservices)). Workspaces in this repository:

| Workspace         | What it is                                                      | Dev URL                 |
| ----------------- | --------------------------------------------------------------- | ----------------------- |
| `services/identity/` | Identity service: accounts, login, email OTP, uploads        | behind the gateway      |
| `services/jobs/`  | Jobs service: job postings and applications                     | behind the gateway      |
| `services/realtime/` | Realtime service: live updates to browsers (Server-Sent Events) | behind the gateway   |
| `services/trust/` | Trust service: reviews, complaints, experience certificates     | behind the gateway      |
| `services/payments/` | Payments service: shift payments, Stripe Connect payouts     | behind the gateway      |
| `services/shifts/` | Shifts service: shift offers (OTP), confirmations, attendance  | behind the gateway      |
| `packages/common/`| `@nurseconnect/common`, shared by every service                 | -                       |
| `Frontend/`       | React 19 + Vite, Zustand, Tailwind                              | `http://localhost:5173` |

The browser only ever talks to the gateway at `http://localhost:5000`.

## Prerequisites

- Node.js 20 or newer
- MongoDB running locally (or a connection string to a hosted instance)

## Getting started

```bash
# 1. Install every workspace from the repo root
npm install

# 2. Create the env files
cp services/identity/.env.example services/identity/.env
cp services/trust/.env.example services/trust/.env
cp services/payments/.env.example services/payments/.env
cp services/shifts/.env.example services/shifts/.env
cp services/jobs/.env.example services/jobs/.env
cp services/realtime/.env.example services/realtime/.env
cp Frontend/.env.example Frontend/.env
#    then fill in services/identity/.env - see "Configuration" below - and copy its
#    JWT_SECRET and INTERNAL_API_TOKEN into each service .env file; the
#    Stripe keys go in services/payments/.env

# 3. Create the first admin account
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=choose-a-strong-one npm run seed:admin

# 4. (optional) Seed demo accounts and data to click through
npm run seed:demo

# 5. Run everything: dev gateway (:5000), identity (:5001), trust (:5002),
#    payments (:5003), shifts (:5004), jobs (:5005), realtime (:5006), web
npm run dev
```

### Demo data

`npm run seed:demo` creates a self-contained dataset — accounts across all four
roles, job postings, applications, notifications, attendance, payments, reviews,
complaints and certificate requests — so every screen has something to show.

All demo accounts use the password **`Demo@12345`**:

| Role     | Email                               | Name                |
| -------- | ----------------------------------- | ------------------- |
| admin    | `admin@demo.nurseconnect.test`      | Platform Admin      |
| hospital | `stmary@demo.nurseconnect.test`     | St. Mary Hospital   |
| hospital | `cityclinic@demo.nurseconnect.test` | City Care Clinic    |
| user     | `rahul@demo.nurseconnect.test`      | Rahul Menon         |
| nurse    | `asha@demo.nurseconnect.test`       | Asha Nair           |
| nurse    | `brian@demo.nurseconnect.test`      | Brian Thomas        |
| nurse    | `chitra@demo.nurseconnect.test`     | Chitra Pillai       |
| nurse    | `daniel@demo.nurseconnect.test`     | Daniel Varghese     |

The script is idempotent: it removes anything it previously created before
seeding again, so it can be re-run freely without touching real records. Pass
`--clean` to remove the dataset and stop. It refuses to run when
`NODE_ENV=production`, since these credentials are public.

### Root scripts

| Command               | What it does                                        |
| --------------------- | --------------------------------------------------- |
| `npm run dev`         | Dev gateway, every service and web together         |
| `npm run dev:gateway` | Node stand-in for the nginx gateway, on :5000       |
| `npm run dev:identity`| Identity service only, on :5001                     |
| `npm run dev:trust`   | Trust service only, on :5002                        |
| `npm run dev:payments`| Payments service only, on :5003                     |
| `npm run dev:shifts`  | Shifts service only, on :5004                       |
| `npm run dev:jobs`    | Jobs service only, on :5005                         |
| `npm run dev:realtime`| Realtime service only, on :5006                     |
| `npm run dev:web`     | Web only                                            |
| `npm run build`       | Production build of the frontend                    |
| `npm start`           | Runs the API in production mode                     |
| `npm run seed:admin`  | Creates or promotes the admin account               |
| `npm run lint`        | Lints every workspace that defines a lint script    |
| `npm test`            | Contract tests for every service                    |

### Tests

`npm test` runs every `services/*/test/` suite. Service suites use the shared harness
[`test-support/system.js`](test-support/system.js), which boots the service
together with the services it calls, in one process, wired over real HTTP
exactly as in production, behind a test-side gateway that routes each path
to its owner. Both use
Vitest and supertest. Each file starts its own in-memory MongoDB (downloaded on
the first run), and Stripe and SMTP are replaced by in-memory fakes, so no
services or credentials are needed. The suite pins the status codes and response
shapes the frontend depends on, which is what keeps the microservice split safe:
the same expectations must hold after every module moves. Redis and S3 storage
paths are covered with `ioredis-mock` and `aws-sdk-client-mock`.

## Running with Docker

The stack runs as twelve containers. No local Node or MongoDB install is needed.

| Service       | Image                         | Role                                              |
| ------------- | ----------------------------- | ------------------------------------------------- |
| `gateway`     | nginx (unprivileged)          | The only public API port; routes by path prefix   |
| `identity`    | `services/identity/Dockerfile`| Accounts, login, OTP, `/uploads`; DB `portal`     |
| `jobs`        | `services/jobs/Dockerfile`    | Job postings, applications; DB `nc_jobs`          |
| `realtime`    | `services/realtime/Dockerfile`| Live updates to browsers (SSE); no database       |
| `rabbitmq`    | `rabbitmq:4.3.6-management-alpine` | Message broker for change events between services |
| `trust`       | `services/trust/Dockerfile`   | Reviews, complaints, certificates; DB `nc_trust`  |
| `payments`    | `services/payments/Dockerfile`| Payments, Stripe payouts; DB `nc_payments`        |
| `shifts`      | `services/shifts/Dockerfile`  | Shift offers, confirmations, attendance; DB `nc_shifts` |
| `mongo`       | `mongo:8`                     | Database                                          |
| `redis`       | `redis:7.4-alpine`            | OTP codes and rate-limit counters                 |
| `objectstore` | `chrislusf/seaweedfs:4.53`    | S3-compatible storage for uploads                 |
| `web`         | `Frontend/Dockerfile`         | The built SPA behind nginx                        |

```bash
cp .env.docker.example .env      # then fill in JWT_SECRET, INTERNAL_API_TOKEN, the MONGO_* passwords,
                                 # Stripe, email and S3 values
docker compose up --build

# load the demo dataset (see the note on NODE_ENV below) - in this order:
docker compose exec -e NODE_ENV=development trust    npm run seed:demo -- --clean
docker compose exec -e NODE_ENV=development payments npm run seed:demo -- --clean
docker compose exec -e NODE_ENV=development shifts   npm run seed:demo -- --clean
docker compose exec -e NODE_ENV=development jobs     npm run seed:demo -- --clean
docker compose exec -e NODE_ENV=development identity npm run seed:demo
docker compose exec -e NODE_ENV=development jobs     npm run seed:demo
docker compose exec -e NODE_ENV=development trust    npm run seed:demo
docker compose exec -e NODE_ENV=development payments npm run seed:demo
docker compose exec -e NODE_ENV=development shifts   npm run seed:demo
```

The SPA is served at `http://localhost:5173` and the API, through the gateway,
at `http://localhost:5000`. No service container publishes a port of its own.

| Command                                | What it does                            |
| -------------------------------------- | --------------------------------------- |
| `docker compose up --build`            | Build and start everything              |
| `docker compose logs -f identity`      | Follow one service's logs               |
| `docker compose exec identity sh`      | Shell into a service container          |
| `docker compose exec identity npm run migrate:uploads` | Copy pre-existing disk uploads into the bucket |
| `docker compose exec trust npm run migrate:from-monolith` | One-off: copy reviews, complaints and certificates out of the monolith's database (safe to re-run) |
| `docker compose exec payments npm run migrate:from-monolith` | One-off: copy payment records out of the monolith's database (safe to re-run) |
| `docker compose exec shifts npm run migrate:from-monolith` | One-off: copy shift offers, confirmations and attendance out of the monolith's database (safe to re-run) |
| `docker compose exec jobs npm run migrate:from-monolith` | One-off: copy job postings and applications out of the monolith's database (safe to re-run) |
| `docker compose exec shifts npm run backfill:parties` | One-off: store nurse and hospital ids on shift records created before realtime (safe to re-run) |
| `docker compose down`                  | Stop; database and uploads survive      |
| `docker compose down -v`               | Stop and **delete** all data            |

### Stripe webhook (local)

Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), then:

```bash
stripe login
stripe listen --forward-to localhost:5000/payment/webhook
# copy the printed whsec_... into STRIPE_WEBHOOK_SECRET in .env, then:
docker compose up -d payments
stripe trigger payment_intent.succeeded   # optional: send a test event
```

`stripe listen` must keep running while you test. Without a secret the
webhook answers 503 and payments still settle through the browser's sync.

### Things worth knowing

**The containerised database is separate from your local one.** Compose runs its
own MongoDB against a named volume, so it starts empty and shares nothing with a
MongoDB installed on the host. Seed it separately.

**`VITE_BASE_URL` is baked in at build time.** Vite inlines `VITE_*` variables
into the bundle, so the API URL is fixed when the web image is built — changing
it needs `docker compose up --build`, not a restart. It also has to be an address
the *browser* can reach, which is why it is `http://localhost:5000` and not
`http://identity:5000`: a compose service name means nothing outside the network.

**The gateway owns the public URLs.**
[`services/gateway/nginx.conf`](services/gateway/nginx.conf) maps every public
path prefix to the container that owns it, so services can move or be added
without the frontend's URLs changing.

**Uploads live in the object store.** Files are stored in a private bucket and
streamed back by the identity service at the same `/uploads/<file>` URLs as before. Files
uploaded before this change sit in the `uploads` volume; run
`npm run migrate:uploads` (above) once to copy them across. Setting
`STORAGE_DRIVER=disk` goes back to the volume, for a single instance per service only.

**Ports, CORS and the API URL move together.** Changing `WEB_PORT` means updating
`CORS_ORIGINS` to match, or the API will reject every call from the SPA.

**The demo seeder refuses to run in production.** The containers set
`NODE_ENV=production`, so seeding needs the explicit
`-e NODE_ENV=development` override shown above. That friction is deliberate — the
demo credentials are published in this README.

Every image runs as non-root (`node` or `nginx`), takes all configuration at
runtime, and defines a health check. `docker compose ps` reports actual health, and
each service drains in-flight requests on SIGTERM rather than being killed outright.

## Running on Kubernetes (kind)

The same stack runs on a local [kind](https://kind.sigs.k8s.io/) cluster named
`nurseconnect`. kind runs the cluster in a single Docker container
(`nurseconnect-control-plane`), so it can be paused and resumed with its data intact.
It does **not** use Docker Desktop's built-in Kubernetes: turning that one off in
Docker Desktop's settings deletes its cluster.

Prerequisites: Docker Desktop and `kubectl`. kind v0.29.0 lives in `.tools\kind.exe`
(kept out of Git):

```powershell
curl.exe -Lo .tools\kind.exe https://kind.sigs.k8s.io/dl/v0.29.0/kind-windows-amd64
# sha256: 7ea3e9af902ddc4ed773704ab932175bfec8eafffff27c4cad6c2f397cd6e4ee
```

| Command | What it does |
| --- | --- |
| `.\scripts\k8s-up.ps1` | Create the cluster (first run: builds and loads the images) or resume it, then wait until every pod is ready. Stops docker compose first (same ports). |
| `.\scripts\k8s-up.ps1 -Build` | Rebuild the images after a code change and restart the pods |
| `.\scripts\k8s-stop.ps1` | Pause: stops the node container. Nothing is deleted |
| `.\scripts\k8s-restore.ps1 -BackupDir <folder>` | Load backups into Mongo and the object store: compose-era dumps, or raw volume copies of an earlier cluster |
| `.\scripts\k8s-down.ps1` | Delete the cluster **and all its data** (asks first) |
| `.\scripts\k8s-up.ps1 -GitOps` | Install Argo CD and let it deploy `deploy/k8s/overlays/gitops` from GitHub (`main`) |
| `.\scripts\public-up.ps1` / `public-down.ps1` | Publish the API on the internet through Tailscale Funnel, or stop publishing |
| `.\scripts\load-test.ps1` | k6 load test that checks the autoscalers scale up and back down |

**GitOps with Argo CD.** `-GitOps` installs Argo CD from
[`deploy/argocd/install`](deploy/argocd/install) in **core mode**: only the
application controller, repo-server and Redis run in the cluster. The UI server,
Dex (SSO), notifications and ApplicationSets are left out, because the full
install next to the app did not fit in the Docker VM.

- UI on demand: **`.\scripts\argocd-ui.ps1`**, then open **http://argocd.localhost:8091**.
  It runs Argo CD's UI on Windows (`argocd admin dashboard`) using your kubectl
  access, so there is no login. It uses Windows memory only while it runs; stop it with Ctrl+C.
- It needs `.tools\argocd.exe` (v3.6.2, kept out of Git). If that file is missing, the
  script prints the commands to download it and check its checksum.
- Browsers resolve every `*.localhost` name to this machine, so no Ingress controller is needed.

From then on Git is the source of truth:

- A manifest change reaches the cluster once it is **merged to `main`** (Argo CD
  checks every ~3 minutes). Local edits and `kubectl edit` are undone by self-heal,
  and `k8s-up.ps1` no longer applies local manifests.
- Code changes ship through CI ([`.github/workflows/images.yml`](.github/workflows/images.yml)):
  a push to `main` that touches code runs the tests, builds the 7 images, pushes
  them to `ghcr.io/sreerajraveendran/nurseconnect-<service>:<commit>` and commits
  the new tag to [`deploy/k8s/overlays/gitops`](deploy/k8s/overlays/gitops)
  (`deploy: images <tag> [skip ci]`). Argo CD then rolls it out.
  Rolling back = reverting that deploy commit.
- The GHCR packages are public, so the cluster pulls without credentials. The web
  image's Stripe key comes from the repository variable `VITE_STRIPE_PUBLISHABLE_KEY`.
- Status: `kubectl -n argocd get application nurseconnect`.
- `overlays/local` (images built on this machine with `k8s-up.ps1 -Build`) remains
  for working without Argo CD and CI.

**Public access (frontend hosted, backend on this laptop).** Anyone can use the
app while this laptop runs the cluster:

```
Visitor -> https://nurseconnect.<account>.workers.dev    static React app (Cloudflare Workers)
        -> https://<this-pc>.<tailnet>.ts.net  --Funnel-->  127.0.0.1:5000 -> gateway -> services
```

- **Frontend: a Cloudflare Worker serving static files**, built from this repo on
  every push to `main` (dashboard: Workers & Pages -> Create -> Continue with
  GitHub). Settings (the lockfile is the workspace's, at the repo root): project
  name `nurseconnect` (must match `name` in `wrangler.jsonc`), root directory
  empty, build command
  `npm ci --workspace=frontend --include-workspace-root && npm run build --workspace=frontend`,
  deploy command `npx wrangler deploy`, build watch paths `Frontend/*`, and
  **build** variables (Settings -> Build -> Variables and secrets, not the
  runtime ones) `NODE_VERSION=22`, `VITE_BASE_URL=https://<this-pc>.<tailnet>.ts.net`
  and `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...`. `wrangler.jsonc` publishes
  `Frontend/dist` and answers unknown paths with `index.html`, so deep links work
  with the app's `BrowserRouter`. Everything in `VITE_*` ends up in public
  JavaScript: never put a secret there.
- **Backend: Tailscale Funnel** gives this PC a fixed HTTPS address that streams
  Server-Sent Events (realtime) and needs no router port. One-time setup: install
  Tailscale, log in, and approve Funnel the first time `public-up.ps1` asks.
- Put the site's address in `.env` as `PUBLIC_WEB_URL=https://nurseconnect.<account>.workers.dev`
  and run `k8s-up.ps1`: it adds that origin to `CORS_ORIGINS` and points Stripe's
  return URLs at it (through the `nurseconnect-secrets` Secret, which overrides
  the localhost values in `config.yaml`).
- Daily use: `k8s-up.ps1` -> `public-up.ps1` -> share the site link ->
  `public-down.ps1` (or `k8s-stop.ps1`, which also turns Funnel off). With the
  backend off, the site still loads but its API calls fail.

**Security of public access.**

- Exposed: only the gateway. Not exposed: Mongo, RabbitMQ, Redis, the object
  store, the services, `/internal/*` routes (the gateway answers 404) and the
  laptop's ports (kind listens on 127.0.0.1 only; Funnel connects outwards, so no
  inbound port is opened and visitors never see your home IP).
- The gateway uses the visitor's real address (trusting only the local hops that
  add `X-Forwarded-For`) and limits each address to 20 requests/s (bursts of 40)
  and 5 realtime streams, with a 30 MB body limit. The services' own rate limits
  (login, OTP, API) apply per visitor behind it.
- `public-up.ps1` refuses to publish unless `NODE_ENV=production` (rate limits
  on), `JWT_SECRET` has at least 32 characters, and the gateway and identity
  answer. It warns about a live Stripe key or a missing `PUBLIC_WEB_URL`.
- Your part: test data only (no real nurses' documents), Stripe test mode, 2FA on
  your GitHub, Cloudflare and Tailscale accounts, Windows device encryption, a
  strong `ADMIN_PASSWORD`, Dependabot alerts on, and Funnel only while you demo.

**Autoscaling and load test.** The gateway, identity and jobs scale between 1 and
3 pods on CPU (60% of each pod's request) with HorizontalPodAutoscalers
([`autoscaling.yaml`](deploy/k8s/base/apps/autoscaling.yaml)); the other services
stay at one pod to fit the Docker VM. `k8s-up.ps1` installs metrics-server
([`deploy/k8s/addons/metrics-server`](deploy/k8s/addons/metrics-server)), which
the autoscalers and `kubectl top` need.

- Those three Deployments have no `replicas:` in Git and the Argo CD Application
  ignores their `/spec/replicas`, so Argo CD never undoes what an autoscaler decided.
- `.\scripts\load-test.ps1` runs [`tests/load/autoscale.js`](tests/load/autoscale.js)
  with k6 (`winget install k6`; a test nurse account in `.env` as `K6_EMAIL` and
  `K6_PASSWORD`): 5 minutes, up to 30 users logging in, listing jobs and reading
  their profile. It records the autoscalers every 10 s, waits for scale-down, and
  reports each one's highest pod count, whether it returned to 1, pod restarts
  and OOM kills, and k6's thresholds (under 1% errors, p95 under 2 s).
- Watch it live in Argo CD (`.\scripts\argocd-ui.ps1`): pods appear and disappear
  under each ReplicaSet, and each HorizontalPodAutoscaler shows its current CPU in
  its live manifest. In a terminal: `kubectl -n nurseconnect get hpa -w`.

The browser uses the same URLs as with compose: web on http://localhost:5173, the
gateway on http://localhost:5000 (published on 127.0.0.1 only, see
[`deploy/k8s/kind-config.yaml`](deploy/k8s/kind-config.yaml)).

- **Manifests:** Kustomize, [`deploy/k8s/base`](deploy/k8s/base) plus the
  [`overlays/local`](deploy/k8s/overlays/local) overlay (image tag `local`, NodePorts).
  The gateway uses [`nginx-k8s.conf`](deploy/k8s/base/apps/nginx-k8s.conf), a copy of
  the compose config pointing at kube-dns. `deploy/k8s/base/data/init-users.js` is a
  copy of `services/mongo/init-users.js`, so keep the two in step.
- **Secrets** come from `.env`: `k8s-up.ps1` builds `nurseconnect-secrets` (including
  each service's `MONGODB_*_URI` and `RABBITMQ_URL`) and `seaweedfs-s3-config`. After
  editing `.env`, run `k8s-up.ps1` again and it restarts the pods.
- **Images** are built locally and loaded into the node (`kind load`); nothing is
  pulled from a registry, hence `imagePullPolicy: Never`.
- **Seeding** works as with compose, through `kubectl exec`, e.g.
  `kubectl -n nurseconnect exec deploy/identity -- env NODE_ENV=development npm run seed:demo`.

## Microservices

The original monolith was split one service at a time; the app worked after
every step.

| Phase | Service    | Owns                                             | Status  |
| ----- | ---------- | ------------------------------------------------ | ------- |
| 0     | -          | tests, shared package, gateway, Redis, storage   | done    |
| 1     | `trust`    | `/ratings`, `/complaint`, `/certificate`         | done    |
| 2     | `payments` | `/payment`, `/nursePay`                          | done    |
| 3     | `shifts`   | `/notifications`, `/confirmation`, `/attendance` | done    |
| 4     | `jobs`     | `/job`, `/api`                                   | done    |
| 5     | `identity` | what remained: `/home`, `/nurse`, `/mail`, `/verif`, `/uploads` | done |

How the services cooperate:

- **One public entry point.** The gateway maps each path prefix to its owner
  ([`nginx.conf`](services/gateway/nginx.conf); `npm run dev` uses
  [`scripts/dev-gateway.mjs`](scripts/dev-gateway.mjs)).
- **A database per service, enforced.** `identity` uses `portal` (the
  original database, now holding only accounts), `jobs` `nc_jobs`, `trust`
  `nc_trust`, `payments` `nc_payments`, `shifts` `nc_shifts`. MongoDB runs with
  authentication on, and each service has its own login limited to its own
  database (`MONGO_<SERVICE>_PASSWORD` in `.env`), so even a compromised
  service cannot read or change another's data. The admin login
  (`MONGO_ROOT_*`) is for maintenance only. Logins are created by
  [`services/mongo/init-users.js`](services/mongo/init-users.js) - automatically
  on a fresh volume, or by hand on an existing one (see the comment in it).
- **Stripe lives in one place.** Only the payments service holds the Stripe
  secret key. A nurse's Stripe Connect account id stays on the nurse record
  (the frontend reads it from `/nurse/me`); payments reads and writes it
  through the identity service's internal API.
- **Data stays with its owner.** Services store only ids of other services'
  records and fetch the details in one batched internal call per request:
  accounts from identity's `POST /internal/accounts/lookup`; jobs and
  applications (with job, recruiter and nurse) from the jobs service's
  `POST /internal/jobs/lookup` and `POST /internal/applications/lookup`. `/internal`
  routes need the shared `INTERNAL_API_TOKEN` and are never exposed by the
  gateway.
- **Shared login.** Every service verifies the identity service's JWT with the
  shared `JWT_SECRET`. Blocked accounts are refused everywhere immediately: the
  identity service keeps their ids in a Redis set (`auth:blocked`) that the
  other services check.
- **Shared storage.** Every service writes uploads to the same bucket; `/uploads`
  is served from one place.
- **Live updates.** When a shift offer, confirmation, attendance record or
  application changes, its service publishes an event (ids only) to the
  RabbitMQ topic exchange `nurseconnect.events`. The realtime service consumes
  them and pushes a "changed" signal over Server-Sent Events to exactly the
  nurse and hospital involved (and admins); their screens then re-fetch through
  the normal, access-checked APIs. Browsers open the stream with a one-time,
  60-second ticket (`POST /events/ticket`), so the login token never appears in
  a URL. A 60 s fallback refresh covers a dropped connection. See
  [`useLiveData`](Frontend/src/hooks/useLiveData.js) and
  [`packages/common/src/events.js`](packages/common/src/events.js).
- **Payments are confirmed by Stripe, not the browser.** Stripe calls
  `POST /payment/webhook` (signature-verified, each event applied once). The
  payments service records the outcome and publishes `payment.succeeded`,
  `payment.failed`, `payment.refunded` or `agreement.paid` to RabbitMQ; shifts
  marks the paid shift paid and identity sets the nurse's agreement, each from
  a durable queue so nothing is lost while a service is down. Marking a shift
  paid or setting an agreement by hand is admin-only. If the webhook is late
  or not configured, the browser's sync (`/payment/update-status`,
  `/nursePay/agreement/confirm`) asks Stripe and has the same effect.
- **Failure isolation.** If `trust` is down, only its routes answer 503. If the
  identity service is down, trust's list endpoints answer 503 while everything
  that needs no account details keeps working.

## Configuration

Each service declares and validates its variables in its own
`src/config/env.js` (shared ones come from `baseEnvSchema` in
`@nurseconnect/common`). A service refuses to start with a readable report if
any are missing or malformed, so configuration mistakes surface at boot rather
than mid-request. Each `services/*/.env.example` lists them all.

Every service needs `MONGODB_URI` (its own database), the shared `JWT_SECRET`
(32+ characters) and, except identity, the shared `INTERNAL_API_TOKEN` and the
URLs of the services it calls. Identity also needs `EMAIL_USER` and
`EMAIL_PASS`; payments needs the Stripe settings.

Frontend variables must be prefixed `VITE_` to reach the bundle, and must never
hold a secret: everything in `Frontend/.env` ships to the browser.

## Architecture

### Services

```
packages/common/     @nurseconnect/common - shared by every service: errors,
                     validation, roles, logging, env loading, Redis, rate
                     limits, upload storage, JWT auth, internal client,
                     attachRefs, app scaffold and server bootstrap
services/<name>/src/ every service has the same shape:
  config/       env validation, database, Redis (and storage where used)
  middleware/   authenticate, rateLimit (and upload where used)
  clients/      internal clients for the services it calls
  modules/      one folder per domain, each with
                  <name>.model.js       Mongoose schema
                  <name>.service.js     business logic and data access
                  <name>.controller.js  HTTP in/out only
                  <name>.routes.js      paths, guards and validation
                  <name>.validation.js  zod schemas (where non-trivial)
  scripts/      demo seeder, one-off data migration
  routes.js     the service's mount table
  app.js        builds the Express app (importable by tests)
  server.js     boots the process, handles graceful shutdown
```

Identity also has `utils/token.js` (the only JWT issuer) and `seedAdmin`.

Requests flow `routes -> middleware -> controller -> service -> model`.
Controllers never talk to Mongoose directly and services never touch `req`/`res`,
which keeps the business logic testable without an HTTP layer.

Handlers are wrapped in `asyncHandler` and `throw` `ApiError`; a single error
middleware maps everything onto a status and a safe client message.

A service never reads another service's database or imports its code:
cross-service reads go through the owner's `/internal` API via a client in
`src/clients/` (e.g. payments asks identity for a nurse's payout profile).

### Frontend

```
Frontend/src/
  api/client.js   axios instance: attaches the bearer token, handles 401
  config/env.js   the only place VITE_ vars are read
  store/          one Zustand store per domain (barrelled through index.js)
  routes/         ProtectedRoute
  components/     shared UI, including SafeHtml
  pages/          route-level screens
```

Every request goes through `api/client.js`, so no call site has to remember to
authenticate — and none can forget.

## Authentication and roles

Login returns a JWT which the client stores and sends as
`Authorization: Bearer <token>`. Identity re-reads the account from its
database on every request, and every other service checks the shared
blocked-accounts set, so blocking an account takes effect everywhere
immediately instead of whenever the token expires.

Four roles: `admin`, `hospital`, `user`, `nurse`. `ProtectedRoute` keeps the
wrong screens from rendering, but authorisation is enforced server-side on every
protected endpoint — the route guard is a usability measure, not the boundary.

Admins cannot self-register. Use `npm run seed:admin`.

## Notes

- Uploads get generated filenames, are filtered by MIME type and capped by
  `MAX_UPLOAD_MB`. `STORAGE_DRIVER` picks where they go: `disk` (under
  `UPLOAD_DIR`, the default for `npm run dev`) or `s3` (any S3-compatible
  bucket, the default under compose). See
  [`packages/common/src/storage.js`](packages/common/src/storage.js).
- Email OTPs are hashed, expiring and attempt-limited. With `REDIS_URL` set they
  live in Redis and are shared by every instance; without it they fall back
  to process memory, which is fine for one local process only. Rate-limit
  counters follow the same rule.
