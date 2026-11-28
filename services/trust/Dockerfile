# syntax=docker/dockerfile:1
#
# Trust service image. Build from the REPOSITORY ROOT (the npm workspace root):
#   docker build -f services/trust/Dockerfile -t nurseconnect-trust .

# ---------------------------------------------------------------- deps
FROM node:22-bookworm-slim AS deps
WORKDIR /app

# Every workspace manifest, so `npm ci` can resolve the lockfile.
COPY package.json package-lock.json ./
COPY services/identity/package.json services/identity/package.json
COPY Frontend/package.json Frontend/package.json
COPY packages/common/package.json packages/common/package.json
COPY services/trust/package.json services/trust/package.json
COPY services/payments/package.json services/payments/package.json
COPY services/shifts/package.json services/shifts/package.json
COPY services/jobs/package.json services/jobs/package.json
COPY services/realtime/package.json services/realtime/package.json

# Only this service and the shared package; no dev dependencies. Nothing here
# has a native addon, so no build toolchain is needed.
RUN npm ci --omit=dev --workspace=trust --workspace=@nurseconnect/common --include-workspace-root

# --------------------------------------------------------------- runtime
FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=5000 \
    UPLOAD_DIR=uploads

WORKDIR /app

# node_modules/@nurseconnect/common is a symlink to /app/packages/common.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY packages/common ./packages/common
COPY services/trust/package.json ./services/trust/package.json
COPY services/trust/src ./services/trust/src

WORKDIR /app/services/trust

# Only used with STORAGE_DRIVER=disk.
RUN mkdir -p uploads && chown -R node:node /app/services/trust/uploads
USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
