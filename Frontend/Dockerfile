# syntax=docker/dockerfile:1
#
# Web image. Build from the REPOSITORY ROOT, not from Frontend/:
#   docker build -f Frontend/Dockerfile -t nurseconnect-web .
#
# IMPORTANT: Vite inlines VITE_* variables at build time, so the API URL is
# baked into the bundle here and cannot be changed by the running container.
# It must be an address the BROWSER can reach - not a compose service name.

# ----------------------------------------------------------------- build
FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY Frontend/package.json Frontend/package.json
COPY services/identity/package.json services/identity/package.json
COPY packages/common/package.json packages/common/package.json
COPY services/trust/package.json services/trust/package.json
COPY services/payments/package.json services/payments/package.json
COPY services/shifts/package.json services/shifts/package.json
COPY services/jobs/package.json services/jobs/package.json
COPY services/realtime/package.json services/realtime/package.json

# Dev dependencies are required: vite is the build tool.
RUN npm ci --workspace=frontend --include-workspace-root

COPY Frontend/ ./Frontend/

ARG VITE_BASE_URL=http://localhost:5000
ARG VITE_STRIPE_PUBLISHABLE_KEY=
ENV VITE_BASE_URL=$VITE_BASE_URL \
    VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY

RUN npm run build --workspace=frontend

# --------------------------------------------------------------- runtime
FROM nginx:1.27-alpine AS runtime

COPY Frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/Frontend/dist /usr/share/nginx/html

# Port 8080 so nginx can run as a non-root user (binding <1024 needs root).
# The `user` directive is only honoured when the master runs as root; dropping
# it avoids a startup warning.
# The pid file must land somewhere the non-root master can write. Matching on
# the directive rather than a specific path keeps this working across nginx base
# images, which disagree on whether the default is /run or /var/run.
RUN sed -i 's|^user  nginx;|# user directive dropped: master runs as the nginx uid|' /etc/nginx/nginx.conf \
 && sed -i -E 's|^pid[[:space:]]+.*;|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
 && grep -q '^pid /tmp/nginx.pid;' /etc/nginx/nginx.conf \
 && chown -R nginx:nginx /usr/share/nginx/html /var/cache/nginx

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
