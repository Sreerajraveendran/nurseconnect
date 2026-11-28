/**
 * The realtime service end to end: tickets, the SSE stream, and delivery of
 * shift and application events to exactly the right browsers - with
 * identity, jobs and shifts running alongside over real HTTP.
 */
import http from "node:http";
import RedisMock from "ioredis-mock";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { resetEvents, setRedis } from "@nurseconnect/common";
import { startConsuming } from "../src/consumer.js";
import { apply, bearer, createAdmin, createJob, registerNurse, registerRecruiter } from "../../identity/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const redis = new RedisMock();
setRedis(redis);
afterAll(() => setRedis(null));

const { api, url } = useSystem(["jobs", "shifts", "realtime"]);

beforeAll(async () => {
  resetEvents();
  await startConsuming();
});

const open = [];
afterEach(() => {
  for (const stream of open.splice(0)) stream.close();
});

/** Opens an SSE stream and collects its events. */
async function connect(who) {
  const { ticket } = (await api().post("/events/ticket").set(bearer(who.token))).body;
  const events = [];
  let request;
  const ready = new Promise((resolve, reject) => {
    request = http.get(`${url("realtime")}/events/stream?ticket=${ticket}`, (res) => {
      if (res.statusCode !== 200) return reject(new Error(`stream answered ${res.statusCode}`));
      let buffer = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        buffer += chunk;
        let end;
        while ((end = buffer.indexOf("\n\n")) >= 0) {
          const block = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          const event = /^event: (.+)$/m.exec(block)?.[1];
          const data = /^data: (.+)$/m.exec(block)?.[1];
          if (event) events.push({ event, data: data ? JSON.parse(data) : null });
          if (event === "ready") resolve();
        }
      });
    });
    request.on("error", reject);
  });
  await ready;
  const stream = { events, changes: () => events.filter((e) => e.event === "change").map((e) => e.data), close: () => request.destroy() };
  open.push(stream);
  return stream;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

describe("stream tickets", () => {
  it("need a valid login, work once and are refused for blocked accounts", async () => {
    expect((await api().post("/events/ticket")).status).toBe(401);

    const nurse = await registerNurse(api);
    const { ticket, expiresIn } = (await api().post("/events/ticket").set(bearer(nurse.token))).body;
    expect(ticket).toMatch(/^[0-9a-f]{64}$/);
    expect(expiresIn).toBe(60);
    // Stored in Redis with a TTL, not as the JWT.
    expect(await redis.ttl(`rt:ticket:${ticket}`)).toBeGreaterThan(0);

    const status = (t) => new Promise((resolve) => {
      const req = http.get(`${url("realtime")}/events/stream?ticket=${t}`, (res) => {
        resolve(res.statusCode);
        req.destroy();
      });
    });
    expect(await status(ticket)).toBe(200);
    expect(await status(ticket)).toBe(401); // single use
    expect(await status("f".repeat(64))).toBe(401);
    expect(await status("not-a-ticket")).toBe(401);

    const admin = await createAdmin(api);
    const second = (await api().post("/events/ticket").set(bearer(nurse.token))).body.ticket;
    await api().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: true });
    expect(await status(second)).toBe(403);
  });
});

describe("change delivery", () => {
  it("reaches the nurse, the hospital and admins - and nobody else", async () => {
    const [hospital, stranger, nurse, otherNurse, admin] = await Promise.all([
      registerRecruiter(api, "hospital"),
      registerRecruiter(api, "hospital"),
      registerNurse(api),
      registerNurse(api),
      createAdmin(api),
    ]);
    const job = await createJob(api, hospital.token);
    const streams = {
      hospital: await connect(hospital),
      stranger: await connect(stranger),
      nurse: await connect(nurse),
      otherNurse: await connect(otherNurse),
      admin: await connect(admin),
    };

    const application = await apply(api, nurse.token, job._id);
    const offer = (await api().post("/notifications/createNotification").set(bearer(hospital.token))
      .send({ notificationdata: application._id, description: "Offer", otp: 222333, date: "2026-12-15", accepted: true })).body.data;
    await api().patch(`/notifications/${offer._id}/read`).set(bearer(nurse.token)).send({ read: true });
    await settle();

    const expected = [
      { kind: "application", id: application._id },
      { kind: "offer", id: offer._id },
      { kind: "offer", id: offer._id },
    ];
    for (const who of ["hospital", "nurse", "admin"]) {
      expect(streams[who].changes().map(({ kind, id }) => ({ kind, id }))).toEqual(expected);
    }
    expect(streams.stranger.changes()).toEqual([]);
    expect(streams.otherNurse.changes()).toEqual([]);

    // Ids only - never the record itself (no OTP over the stream).
    expect(JSON.stringify(streams.nurse.events)).not.toContain("222333");
  });
});
