/**
 * Contract tests for the identity surface: /home (recruiters, hospitals,
 * admins), /nurse, /mail and /verif. These pin today's status codes and
 * response shapes so the service split can be checked against them.
 */
import { describe, expect, it } from "vitest";
import { sentCodes } from "./fakes.js";
import {
  PASSWORD,
  PNG,
  bearer,
  createAdmin,
  registerNurse,
  registerRecruiter,
  useTestApp,
} from "./helpers.js";

const { api } = useTestApp();

describe("/home - recruiters, hospitals, admins", () => {
  it("registers with an image, signs in, and never returns the hash", async () => {
    const { body, email } = await registerRecruiter(api, "hospital");
    expect(body).toMatchObject({ success: true, token: expect.any(String) });
    expect(body.data).toMatchObject({ email, role: "hospital" });
    expect(body.data.image).toMatch(/^\/uploads\/.+\.png$/);
    expect(body.data.password).toBeUndefined();

    const login = await api().post("/home/login").send({ email, password: PASSWORD, role: "hospital" });
    expect(login.status).toBe(200);
    expect(login.body).toMatchObject({ success: true, message: "Login success", token: expect.any(String) });
    expect(login.body.data.password).toBeUndefined();
  });

  it("serves the uploaded image back from /uploads", async () => {
    const { body } = await registerRecruiter(api, "user");
    const res = await api().get(body.data.image);
    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("rejects registration without an image, as admin, or with a reused email", async () => {
    const noImage = await api()
      .post("/home/register")
      .field("name", "x").field("email", "a@example.test").field("password", PASSWORD);
    expect(noImage.status).toBe(400);

    const asAdmin = await api()
      .post("/home/register")
      .field("name", "x").field("email", "b@example.test").field("password", PASSWORD)
      .field("role", "admin").attach("image", PNG, "a.png");
    expect(asAdmin.status).toBe(400);

    const { email } = await registerRecruiter(api, "user");
    const dup = await api()
      .post("/home/register")
      .field("name", "x").field("email", email).field("password", PASSWORD)
      .attach("image", PNG, "a.png");
    expect(dup.status).toBe(409);
  });

  it("rejects a wrong password and a wrong role", async () => {
    const { email } = await registerRecruiter(api, "user");
    const wrongPw = await api().post("/home/login").send({ email, password: "nope-nope", role: "user" });
    expect(wrongPw.status).toBe(400);
    const wrongRole = await api().post("/home/login").send({ email, password: PASSWORD, role: "hospital" });
    expect(wrongRole.status).toBe(403);
  });

  it("returns the caller from /me and requires a token", async () => {
    const { token, id } = await registerRecruiter(api, "user");
    const me = await api().get("/home/me").set(bearer(token));
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ success: true, data: { _id: id } });
    expect((await api().get("/home/me")).status).toBe(401);
    expect((await api().get("/home/me").set(bearer("garbage"))).status).toBe(401);
  });

  it("lets a recruiter update only their own profile", async () => {
    const a = await registerRecruiter(api, "user");
    const b = await registerRecruiter(api, "user");

    const own = await api().put(`/home/update/${a.id}`).set(bearer(a.token)).send({ location: "Kochi" });
    expect(own.status).toBe(200);
    expect(own.body).toMatchObject({ success: true, data: { location: "Kochi" } });

    const other = await api().put(`/home/update/${b.id}`).set(bearer(a.token)).send({ location: "x" });
    expect(other.status).toBe(403);

    const smuggled = await api().put(`/home/update/${a.id}`).set(bearer(a.token)).send({ role: "admin" });
    expect(smuggled.status).toBe(400);
  });

  it("exposes admin-only counts, lists and blocking", async () => {
    const admin = await createAdmin(api);
    const user = await registerRecruiter(api, "user");
    await registerRecruiter(api, "hospital");

    expect((await api().get("/home/allusers").set(bearer(user.token))).status).toBe(403);

    const users = await api().get("/home/allusers").set(bearer(admin.token));
    expect(users.body).toEqual({ total: 1 });
    const hospitals = await api().get("/home/allhospitals").set(bearer(admin.token));
    expect(hospitals.body).toEqual({ total: 1 });

    const list = await api().get("/home/totalUsers").set(bearer(admin.token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(3);

    const block = await api().put(`/home/block/${user.id}`).set(bearer(admin.token)).send({ block: true });
    expect(block.status).toBe(200);
    expect(block.body.data.block).toBe(true);

    // A blocked account is refused immediately, even with a still-valid token.
    expect((await api().get("/home/me").set(bearer(user.token))).status).toBe(403);
    const relogin = await api().post("/home/login").send({ email: user.email, password: PASSWORD, role: "user" });
    expect(relogin.status).toBe(403);
  });

  it("returns a user by id as a bare document", async () => {
    const a = await registerRecruiter(api, "user");
    const res = await api().get(`/home/${a.id}`).set(bearer(a.token));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ _id: a.id, email: a.email });
    expect((await api().get("/home/not-an-id").set(bearer(a.token))).status).toBe(400);
  });
});

describe("/nurse", () => {
  it("registers, signs in, and returns /me", async () => {
    const nurse = await registerNurse(api);
    expect(nurse.body).toMatchObject({ success: true, token: expect.any(String) });
    expect(nurse.body.data).toMatchObject({ verified: false, blocked: false, experience: "fresher" });

    const login = await api().post("/nurse/login").send({ email: nurse.email, password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body).toMatchObject({ success: true, message: "Login success" });

    const me = await api().get("/nurse/me").set(bearer(nurse.token));
    expect(me.body.data._id).toBe(nurse.id);
  });

  it("updates the profile with certificate uploads stored as bare filenames", async () => {
    const nurse = await registerNurse(api);
    const res = await api()
      .put(`/nurse/update/${nurse.id}`)
      .set(bearer(nurse.token))
      .field("about", "ICU nurse")
      .attach("image", PNG, "me.png")
      .attach("Nursingcertificate", PNG, "cert.png");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe(true);
    expect(res.body.message).toEqual(res.body.data); // historic shape
    expect(res.body.data.about).toBe("ICU nurse");
    expect(res.body.data.image).toMatch(/^[^/]+\.png$/);
    expect((await api().get(`/uploads/${res.body.data.image}`)).status).toBe(200);
  });

  it("refuses moderation flags through the self-update endpoint", async () => {
    const nurse = await registerNurse(api);
    const res = await api().put(`/nurse/update/${nurse.id}`).set(bearer(nurse.token)).send({ verified: true });
    expect(res.status).toBe(400);
  });

  it("sets the agreement only from a confirmed payment, or by an admin - never by the nurse", async () => {
    const a = await registerNurse(api);
    const b = await registerNurse(api);
    const admin = await createAdmin(api);
    // A nurse setting her own flag would skip the fee.
    expect((await api().put(`/nurse/agreement/${a.id}`).set(bearer(a.token)).send({ agreement: true })).status).toBe(403);
    expect((await api().put(`/nurse/agreement/${b.id}`).set(bearer(a.token)).send({ agreement: true })).status).toBe(403);

    const manual = await api().put(`/nurse/agreement/${a.id}`).set(bearer(admin.token)).send({ agreement: true });
    expect(manual.status).toBe(200);
    expect(manual.body.data.agreement).toBe(true);
  });

  it("lets staff browse nurses but not other nurses", async () => {
    const nurse = await registerNurse(api);
    const hospital = await registerRecruiter(api, "hospital");
    const list = await api().get("/nurse/fetchnurses").set(bearer(hospital.token));
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body[0].password).toBeUndefined();
    expect((await api().get("/nurse/fetchnurses").set(bearer(nurse.token))).status).toBe(403);
  });

  it("gives admins verify, block and count", async () => {
    const admin = await createAdmin(api);
    const nurse = await registerNurse(api);

    const verify = await api().put(`/nurse/verify/${nurse.id}`).set(bearer(admin.token)).send({ verified: true });
    expect(verify.body.data.verified).toBe(true);

    const count = await api().get("/nurse/allnurse").set(bearer(admin.token));
    expect(count.body).toEqual({ total: 1 });

    const block = await api().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: true });
    expect(block.body.data.blocked).toBe(true);
    expect((await api().get("/nurse/me").set(bearer(nurse.token))).status).toBe(403);

    expect((await api().put(`/nurse/verify/${nurse.id}`).set(bearer(nurse.token)).send({ verified: true })).status)
      .toBe(403);
  });

  it("returns a nurse by id as a bare document", async () => {
    const nurse = await registerNurse(api);
    const res = await api().get(`/nurse/${nurse.id}`).set(bearer(nurse.token));
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(nurse.id);
  });
});

describe("/mail and /verif", () => {
  it("issues and verifies an email OTP exactly once", async () => {
    const email = "otp@example.test";
    const send = await api().post("/mail/send-code").send({ email });
    expect(send.status).toBe(200);
    expect(send.body).toMatchObject({ success: true });

    const code = sentCodes.get(email);
    expect(code).toMatch(/^\d{6}$/);

    const wrong = await api().post("/mail/verify-code").send({ email, code: code === "111111" ? "222222" : "111111" });
    expect(wrong.status).toBe(400);

    const ok = await api().post("/mail/verify-code").send({ email, code });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ success: true, message: "Email verified successfully!" });

    const reused = await api().post("/mail/verify-code").send({ email, code });
    expect(reused.status).toBe(400);
  });

  it("locks the code after five wrong guesses", async () => {
    const email = "lock@example.test";
    await api().post("/mail/send-code").send({ email });
    const code = sentCodes.get(email);
    const wrong = code === "111111" ? "222222" : "111111";
    for (let i = 0; i < 5; i += 1) {
      await api().post("/mail/verify-code").send({ email, code: wrong });
    }
    const res = await api().post("/mail/verify-code").send({ email, code });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Too many/);
  });

  it("reports phone validation as unavailable when not configured", async () => {
    const res = await api().get("/verif/validate-phone").query({ phone: "9999999999" });
    expect(res.status).toBe(503);
  });
});

describe("platform", () => {
  it("answers /healthz and returns JSON 404s", async () => {
    expect((await api().get("/healthz")).body.status).toBe("ok");
    const missing = await api().get("/nope");
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
  });
});
