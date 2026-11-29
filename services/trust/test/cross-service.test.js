/**
 * Behaviour that only exists because trust is a separate service: blocked
 * accounts enforced through the shared Redis set, and a clean failure when
 * the identity service cannot be reached.
 */
import RedisMock from "ioredis-mock";
import { afterAll, describe, expect, it } from "vitest";
import { setRedis } from "@nurseconnect/common";
import { bearer, createAdmin, registerNurse, registerRecruiter, useServices } from "./helpers.js";

// One Redis for both services, as in compose.
const redis = new RedisMock();
setRedis(redis);
afterAll(() => setRedis(null));

const { api, identityApi, stopIdentity } = useServices();

describe("blocked accounts", () => {
  it("are refused by trust as soon as identity blocks them, and let back in on unblock", async () => {
    const admin = await createAdmin(identityApi);
    const nurse = await registerNurse(identityApi);

    expect((await api().get("/complaint/all").set(bearer(nurse.token))).status).toBe(200);

    await identityApi().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: true });
    const blocked = await api().get("/complaint/all").set(bearer(nurse.token));
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toMatch(/blocked/);

    await identityApi().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: false });
    expect((await api().get("/complaint/all").set(bearer(nurse.token))).status).toBe(200);
  });

  it("covers recruiters and hospitals too", async () => {
    const admin = await createAdmin(identityApi);
    const user = await registerRecruiter(identityApi, "user");
    await identityApi().put(`/home/block/${user.id}`).set(bearer(admin.token)).send({ block: true });
    expect((await api().get("/complaint/all").set(bearer(user.token))).status).toBe(403);
  });
});

describe("identity unavailable", () => {
  // Kept last in the file: it stops the identity server.
  it("answers 503 on reads that need account details, and still serves the rest", async () => {
    const hospital = await registerRecruiter(identityApi, "hospital");
    const nurse = await registerNurse(identityApi);
    await api().post("/ratings/create").set(bearer(hospital.token)).send({ nurse: nurse.id, rating: 5 });

    await stopIdentity();

    const list = await api().get("/ratings/getreviews").set(bearer(hospital.token));
    expect(list.status).toBe(503);
    expect(list.body).toEqual({ success: false, message: "The identity service is unavailable" });

    // Writes and author-scoped reads need no account details.
    const complaint = await api().post("/complaint/create").set(bearer(nurse.token)).send({ complaint: "x" });
    expect(complaint.status).toBe(201);
    expect((await api().get("/complaint/all").set(bearer(nurse.token))).status).toBe(200);
  });
});
