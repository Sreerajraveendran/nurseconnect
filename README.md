# NurseConnect

A job portal connecting nurses with hospitals and recruiters: job postings and
applications, shift attendance, Stripe payments and payouts, experience
certificates, reviews and complaints, plus an admin console.

Two workspaces in one repository:

| Workspace   | Stack                                   | Dev URL                 |
| ----------- | --------------------------------------- | ----------------------- |
| `Backend/`  | Node + Express 5, Mongoose, Stripe, JWT  | `http://localhost:5000` |
| `Frontend/` | React 19 + Vite, Zustand, Tailwind       | `http://localhost:5173` |

## Prerequisites

- Node.js 20 or newer
- MongoDB running locally (or a connection string to a hosted instance)

## Getting started

```bash
# 1. Install both workspaces from the repo root
npm install

# 2. Create the env files
cp Backend/.env.example Backend/.env
cp Frontend/.env.example Frontend/.env
#    then fill in Backend/.env - see "Configuration" below

# 3. Create the first admin account
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=choose-a-strong-one npm run seed:admin

# 4. (optional) Seed demo accounts and data to click through
npm run seed:demo

# 5. Run both servers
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
| `npm run dev`         | Runs API and web together                           |
| `npm run dev:api`     | API only                                            |
| `npm run dev:web`     | Web only                                            |
| `npm run build`       | Production build of the frontend                    |
| `npm start`           | Runs the API in production mode                     |
| `npm run seed:admin`  | Creates or promotes the admin account               |
| `npm run lint`        | Lints every workspace that defines a lint script    |

## Running with Docker

The stack runs as three containers — MongoDB, the API, and the built SPA behind
nginx. No local Node or MongoDB install is needed.

```bash
cp .env.docker.example .env      # then fill in JWT_SECRET, Stripe and email values
docker compose up --build

# load the demo dataset (see the note on NODE_ENV below)
docker compose exec -e NODE_ENV=development api npm run seed:demo
```

The SPA is served at `http://localhost:5173` and the API at
`http://localhost:5000`.

| Command                                | What it does                            |
| -------------------------------------- | --------------------------------------- |
| `docker compose up --build`            | Build and start everything              |
| `docker compose logs -f api`           | Follow API logs                         |
| `docker compose exec api sh`           | Shell into the API container            |
| `docker compose down`                  | Stop; database and uploads survive      |
| `docker compose down -v`               | Stop and **delete** all data            |

### Things worth knowing

**The containerised database is separate from your local one.** Compose runs its
own MongoDB against a named volume, so it starts empty and shares nothing with a
MongoDB installed on the host. Seed it separately.

**`VITE_BASE_URL` is baked in at build time.** Vite inlines `VITE_*` variables
into the bundle, so the API URL is fixed when the web image is built — changing
it needs `docker compose up --build`, not a restart. It also has to be an address
the *browser* can reach, which is why it is `http://localhost:5000` and not
`http://api:5000`: the compose service name means nothing outside the network.

**Ports, CORS and the API URL move together.** Changing `WEB_PORT` means updating
`CORS_ORIGINS` to match, or the API will reject every call from the SPA.

**The demo seeder refuses to run in production.** The containers set
`NODE_ENV=production`, so seeding needs the explicit
`-e NODE_ENV=development` override shown above. That friction is deliberate — the
demo credentials are published in this README.

Both images run as non-root (`node` and `nginx`), take all configuration at
runtime, and define health checks. `docker compose ps` reports actual health, and
the API drains in-flight requests on SIGTERM rather than being killed outright.

## Configuration

All backend variables are declared and validated in
[`Backend/src/config/env.js`](Backend/src/config/env.js). The process refuses to
start with a readable report if any are missing or malformed, so configuration
mistakes surface at boot rather than mid-request.

The required ones are `MONGODB_URI`, `JWT_SECRET` (32+ characters),
`STRIPE_SECRET_KEY`, `EMAIL_USER` and `EMAIL_PASS`. Everything else has a
sensible default — see `Backend/.env.example` for the full list.

Frontend variables must be prefixed `VITE_` to reach the bundle, and must never
hold a secret: everything in `Frontend/.env` ships to the browser.

## Architecture

### Backend

```
Backend/src/
  config/       env validation, database, logger, Stripe client
  middleware/   authenticate, authorize, validate, upload, rateLimit, error
  modules/      one folder per domain, each with
                  <name>.model.js       Mongoose schema
                  <name>.service.js     business logic and data access
                  <name>.controller.js  HTTP in/out only
                  <name>.routes.js      paths, guards and validation
                  <name>.validation.js  zod schemas (where non-trivial)
  utils/        ApiError, asyncHandler, pick, token, sanitizeHtml
  scripts/      seedAdmin
  routes.js     the single mount table for every module
  app.js        builds the Express app (importable by tests)
  server.js     boots the process, handles graceful shutdown
```

Requests flow `routes -> middleware -> controller -> service -> model`.
Controllers never talk to Mongoose directly and services never touch `req`/`res`,
which keeps the business logic testable without an HTTP layer.

Handlers are wrapped in `asyncHandler` and `throw` `ApiError`; a single error
middleware maps everything onto a status and a safe client message.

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
`Authorization: Bearer <token>`. The API re-reads the account from the database
on every request rather than trusting the token body, so blocking an account
takes effect immediately instead of whenever the token expires.

Four roles: `admin`, `hospital`, `user`, `nurse`. `ProtectedRoute` keeps the
wrong screens from rendering, but authorisation is enforced server-side on every
protected endpoint — the route guard is a usability measure, not the boundary.

Admins cannot self-register. Use `npm run seed:admin`.

## Notes

- Uploads are written to `Backend/uploads/` with generated filenames, filtered
  by MIME type and capped by `MAX_UPLOAD_MB`. They are runtime data and are not
  tracked in git.
- Email OTPs live in memory (`Backend/src/modules/verification/otpStore.js`).
  They are hashed, expiring and attempt-limited, but they do not survive a
  restart and are not shared between instances — move this to Redis before
  running more than one API process.
