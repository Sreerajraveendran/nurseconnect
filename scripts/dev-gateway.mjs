/**
 * Local stand-in for the nginx gateway, for `npm run dev` without Docker.
 * Mirrors the prefix routing in services/gateway/nginx.conf: the browser keeps
 * calling one URL (http://localhost:5000) and each prefix goes to the process
 * that owns it.
 *
 *   DEV_GATEWAY_PORT  (5000)                   where the browser connects
 *   IDENTITY_URL      (http://localhost:5001)  the identity service
 *   TRUST_URL         (http://localhost:5002)  the trust service
 *   PAYMENTS_URL      (http://localhost:5003)  the payments service
 *   SHIFTS_URL        (http://localhost:5004)  the shifts service
 *   JOBS_URL          (http://localhost:5005)  the jobs service
 *   REALTIME_URL      (http://localhost:5006)  the realtime service
 */
import http from "node:http";

const PORT = Number(process.env.DEV_GATEWAY_PORT ?? 5000);
const IDENTITY = new URL(process.env.IDENTITY_URL ?? "http://localhost:5001");
const TRUST = new URL(process.env.TRUST_URL ?? "http://localhost:5002");
const PAYMENTS = new URL(process.env.PAYMENTS_URL ?? "http://localhost:5003");
const SHIFTS = new URL(process.env.SHIFTS_URL ?? "http://localhost:5004");
const JOBS = new URL(process.env.JOBS_URL ?? "http://localhost:5005");
const REALTIME = new URL(process.env.REALTIME_URL ?? "http://localhost:5006");

/** Prefix -> upstream. Keep in step with services/gateway/nginx.conf. */
const ROUTES = [
  ["/ratings", TRUST],
  ["/complaint", TRUST],
  ["/certificate", TRUST],
  ["/payment", PAYMENTS],
  ["/nursePay", PAYMENTS],
  ["/notifications", SHIFTS],
  ["/confirmation", SHIFTS],
  ["/attendance", SHIFTS],
  ["/job", JOBS],
  ["/api", JOBS],
  ["/events", REALTIME],
];

function upstreamFor(path) {
  for (const [prefix, target] of ROUTES) {
    if (path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`)) return target;
  }
  return IDENTITY;
}

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

http
  .createServer((req, res) => {
    if (req.url.startsWith("/internal")) {
      return sendJson(res, 404, { success: false, message: "Not found" });
    }

    const target = upstreamFor(req.url);
    const upstream = http.request(
      {
        hostname: target.hostname,
        port: target.port,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, "x-forwarded-for": req.socket.remoteAddress },
      },
      (response) => {
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
      },
    );

    upstream.on("error", () => {
      if (!res.headersSent) {
        sendJson(res, 503, { success: false, message: "Service temporarily unavailable" });
      } else {
        res.destroy();
      }
    });
    req.pipe(upstream);
  })
  .listen(PORT, () => {
    console.log(
      `dev gateway on http://localhost:${PORT} -> identity ${IDENTITY.origin}, trust ${TRUST.origin}, ` +
        `payments ${PAYMENTS.origin}, shifts ${SHIFTS.origin}, jobs ${JOBS.origin}, realtime ${REALTIME.origin}`,
    );
  });
