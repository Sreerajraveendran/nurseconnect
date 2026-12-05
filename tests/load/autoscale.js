// k6 load test that proves the autoscalers work (deploy/k8s/base/apps/autoscaling.yaml).
// Run it with scripts/load-test.ps1, which also records the replica counts.
//
//   k6 run -e BASE_URL=http://localhost:5000 -e K6_EMAIL=... -e K6_PASSWORD=... tests/load/autoscale.js
//
// Load shape: 1 min up to 20 users, 3 min at 30, 1 min down to 0. Each user
// logs in (identity: bcrypt, the most CPU-hungry call), then loops over the
// public job list (jobs + Mongo) and its own profile (identity), logging in
// again every 4th round. That keeps identity, jobs and the gateway busy enough
// to pass their 60% CPU targets, so each should grow from 1 to 2-3 pods.
//
// Each virtual user sends its own X-Forwarded-For address from 203.0.113.0/24
// (reserved for documentation, never a real host). Locally the gateway trusts
// that header from the private Docker hop, so every user gets its own
// rate-limit budget instead of all of them sharing one and getting 429s.
// From the internet this cannot be faked: Funnel appends the real address and
// the gateway takes the right-most untrusted one.
import http from "k6/http";
import { check, fail, sleep } from "k6";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:5000").replace(/\/$/, "");
const EMAIL = __ENV.K6_EMAIL;
const PASSWORD = __ENV.K6_PASSWORD;

export const options = {
  stages: [
    { duration: "1m", target: 20 },
    { duration: "3m", target: 30 },
    { duration: "1m", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"], // under 1% errors
    http_req_duration: ["p(95)<2000"], // 95% of requests under 2 s on a laptop
    checks: ["rate>0.99"],
  },
};

function headers(token) {
  const h = {
    "Content-Type": "application/json",
    "X-Forwarded-For": `203.0.113.${(__VU % 254) + 1}`,
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function login() {
  const res = http.post(`${BASE_URL}/nurse/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: headers(),
    tags: { name: "POST /nurse/login" },
  });
  const ok = check(res, {
    "login 200": (r) => r.status === 200,
    "login returns a token": (r) => Boolean(r.json("token")),
  });
  return ok ? res.json("token") : null;
}

// Runs once before the load: stop early with a clear message instead of five
// minutes of failures when the account or the cluster is not right.
export function setup() {
  if (!EMAIL || !PASSWORD) fail("Set K6_EMAIL and K6_PASSWORD (a test nurse account) in .env.");
  const health = http.get(`${BASE_URL}/gateway/healthz`);
  if (health.status !== 200) fail(`The gateway does not answer at ${BASE_URL} (status ${health.status}).`);
  const res = http.post(`${BASE_URL}/nurse/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.255" },
  });
  if (res.status !== 200) fail(`Test login failed (status ${res.status}): check K6_EMAIL / K6_PASSWORD.`);
}

let token = null;
let round = 0;

export default function () {
  if (!token || round % 4 === 0) token = login() || token;
  round++;

  const jobs = http.get(`${BASE_URL}/job/alljobs`, { headers: headers(), tags: { name: "GET /job/alljobs" } });
  check(jobs, { "job list 200": (r) => r.status === 200 });

  if (token) {
    const me = http.get(`${BASE_URL}/nurse/me`, { headers: headers(token), tags: { name: "GET /nurse/me" } });
    check(me, { "profile 200": (r) => r.status === 200 });
  }

  sleep(0.5 + Math.random() * 0.5);
}
