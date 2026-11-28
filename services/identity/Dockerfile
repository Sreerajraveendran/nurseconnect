# syntax=docker/dockerfile:1
#
# Identity service image. Build from the REPOSITORY ROOT:
#   docker build -f services/identity/Dockerfile -t nurseconnect-identity .
#
# The root is the npm workspace root, so the lockfile and every workspace
# manifest have to be in the build context for `npm ci` to resolve.

# ---------------------------------------------------------------- deps
FROM node:22-bookworm-slim AS deps
WORKDIR /app

# bcrypt is a native addon. It normally installs from a prebuilt binary, but
# the toolchain is here so a missing prebuild falls back to compiling instead
# of failing the build.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*

# Manifests first: this layer is cached until a dependency actually changes,
# so source edits do not trigger a reinstall.
COPY package.json package-lock.json ./
COPY services/identity/package.json services/identity/package.json
COPY Frontend/package.json Frontend/package.json
COPY packages/common/package.json packages/common/package.json
COPY services/trust/package.json services/trust/package.json
COPY services/payments/package.json services/payments/package.json
COPY services/shifts/package.json services/shifts/package.json
COPY services/jobs/package.json services/jobs/package.json
COPY services/realtime/package.json services/realtime/package.json

# --omit=dev drops nodemon and the root's concurrently.
RUN npm ci --omit=dev --workspace=identity --workspace=@nurseconnect/common --include-workspace-root

# --------------------------------------------------------------- runtime
FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=5000 \
    UPLOAD_DIR=uploads

WORKDIR /app

# Workspace installs hoist to the root node_modules; Node's resolution walks up
# from /app/services/identity/src, so this is all that is needed.
# node_modules/@nurseconnect/common is a symlink to /app/packages/common.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY packages/common ./packages/common

# Source last - the layer that changes most often.
COPY services/identity/package.json ./services/identity/package.json
COPY services/identity/src ./services/identity/src

# With STORAGE_DRIVER=disk, uploads are written relative to cwd, so cwd must
# be the workspace directory.
WORKDIR /app/services/identity

# Run unprivileged. `node` (uid 1000) ships with the base image.
RUN mkdir -p uploads && chown -R node:node /app/services/identity/uploads
USER node

EXPOSE 5000

# Uses the app's own liveness route rather than a shell probe.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Direct exec form: the server installs SIGTERM/SIGINT handlers and drains
# in-flight requests itself, so it must receive the signal as PID 1.
CMD ["node", "src/server.js"]
