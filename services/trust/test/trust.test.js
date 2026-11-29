/**
 * Contract tests for /ratings, /complaint and /certificate, now served by the
 * trust service. The expected shapes are unchanged from the monolith's tests:
 * account details that used to come from populate() now come from the
 * identity service, and the responses must look exactly the same.
 */
import { describe, expect, it } from "vitest";
import {
  PNG,
  bearer,
  createAdmin,
  registerNurse,
  registerRecruiter,
  useServices,
} from "./helpers.js";

const { api, identityApi } = useServices();

describe("/ratings", () => {
  it("lets staff review a nurse once; the list is public and shows both accounts", async () => {
    const hospital = await registerRecruiter(identityApi, "hospital");
    const nurse = await registerNurse(identityApi);

    const created = await api()
      .post("/ratings/create").set(bearer(hospital.token)).send({ nurse: nurse.id, rating: 5, review: "Great" });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ user: hospital.id, nurse: nurse.id, rating: 5 });

    const dup = await api().post("/ratings/create").set(bearer(hospital.token)).send({ nurse: nurse.id, rating: 4 });
    expect(dup.status).toBe(409);

    expect((await api().post("/ratings/create").set(bearer(nurse.token)).send({ nurse: nurse.id, rating: 5 })).status)
      .toBe(403);
    expect((await api().post("/ratings/create").set(bearer(hospital.token)).send({ nurse: nurse.id, rating: 9 })).status)
      .toBe(400);

    const list = await api().get("/ratings/getreviews").set(bearer(hospital.token));
    expect(list.status).toBe(200);
    expect(list.body.total).toEqual(list.body.data); // historic key
    expect(list.body.data[0]).toMatchObject({
      user: { _id: hospital.id, role: "hospital", name: expect.any(String), image: expect.any(String) },
      nurse: { _id: nurse.id, verified: false },
    });
    // Only the fields the old populate selected - nothing extra leaks.
    expect(Object.keys(list.body.data[0].user).sort()).toEqual(["_id", "email", "image", "name", "role"]);
    expect(Object.keys(list.body.data[0].nurse).sort()).toEqual(["_id", "email", "name", "verified"]);
  });

  it("shows account changes immediately (no stale copies)", async () => {
    const hospital = await registerRecruiter(identityApi, "hospital");
    const nurse = await registerNurse(identityApi);
    const admin = await createAdmin(identityApi);
    await api().post("/ratings/create").set(bearer(hospital.token)).send({ nurse: nurse.id, rating: 5 });

    await identityApi().put(`/nurse/verify/${nurse.id}`).set(bearer(admin.token)).send({ verified: true });
    const list = await api().get("/ratings/getreviews").set(bearer(hospital.token));
    expect(list.body.data[0].nurse.verified).toBe(true);
  });
});

describe("/complaint", () => {
  it("files complaints as the caller, with images, scoped by author", async () => {
    const nurse = await registerNurse(identityApi);
    const user = await registerRecruiter(identityApi, "user");
    const admin = await createAdmin(identityApi);

    const byNurse = await api()
      .post("/complaint/create").set(bearer(nurse.token))
      .field("complaint", "Late payment").attach("images", PNG, "proof.png");
    expect(byNurse.status).toBe(201);
    expect(byNurse.body).toMatchObject({ success: true, message: "Complaint submitted successfully" });
    expect(byNurse.body.data).toMatchObject({ nurse: nurse.id, read: null });
    expect(byNurse.body.data.images[0]).toMatch(/^uploads\/.+\.png$/);
    // Written by trust, served from the shared storage by the /uploads owner.
    expect((await identityApi().get(`/${byNurse.body.data.images[0]}`)).status).toBe(200);

    await api().post("/complaint/create").set(bearer(user.token)).send({ complaint: "Rude staff" });

    const mine = await api().get("/complaint/all").set(bearer(nurse.token));
    expect(mine.body.data).toHaveLength(1);
    const all = await api().get("/complaint/all").set(bearer(admin.token));
    expect(all.body.data).toHaveLength(2);
    expect(all.body.data.find((c) => c.nurse)?.nurse).toMatchObject({ _id: nurse.id, phone: expect.any(String) });
    expect(all.body.data.find((c) => c.user)?.user).toMatchObject({ _id: user.id, role: "user" });
    // Populate left an absent ref absent; so does the identity lookup.
    expect(all.body.data.find((c) => c.nurse)).not.toHaveProperty("user");

    const read = await api()
      .put(`/complaint/${byNurse.body.data._id}/read`).set(bearer(admin.token)).send({ read: true });
    expect(read.body).toMatchObject({ success: true, message: "Read status updated", data: { read: true } });
    expect((await api().put(`/complaint/${byNurse.body.data._id}/read`).set(bearer(nurse.token)).send({ read: true })).status)
      .toBe(403);
  });
});

describe("/certificate", () => {
  it("lets a nurse request and an admin issue an experience certificate", async () => {
    const nurse = await registerNurse(identityApi);
    const admin = await createAdmin(identityApi);

    // No email in the body: the service asks identity for the caller's email.
    const req = await api().post("/certificate/request").set(bearer(nurse.token)).send({ optionaldata: "2 years ICU" });
    expect(req.status).toBe(201);
    expect(req.body.data).toMatchObject({ nurse: nurse.id, email: nurse.email, optionaldata: "2 years ICU" });

    const list = await api().get("/certificate/allRequests").set(bearer(admin.token));
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body[0].nurse).toMatchObject({ _id: nurse.id, experience: "fresher", verified: false });
    // The certificate PDF's tenure starts at the join date - it must be present.
    expect(new Date(list.body[0].nurse.createdAt).getTime()).toBe(new Date(nurse.body.data.createdAt).getTime());

    const issued = await api()
      .put(`/certificate/update/${req.body.data._id}`).set(bearer(admin.token))
      .attach("certificate", PNG, "cert.png");
    expect(issued.status).toBe(200);
    expect(issued.body).toMatchObject({ success: true, message: "Certificate updated successfully" });
    expect(issued.body.data.certificate).toMatch(/^[^/]+\.png$/);
    expect((await identityApi().get(`/uploads/${issued.body.data.certificate}`)).status).toBe(200);

    expect((await api().put(`/certificate/update/${req.body.data._id}`).set(bearer(nurse.token))).status).toBe(403);
    const hospital = await registerRecruiter(identityApi, "hospital");
    expect((await api().get("/certificate/allRequests").set(bearer(hospital.token))).status).toBe(403);
  });
});

describe("/certificate PDF", () => {
  it("accepts the admin page's generated PDF and serves it back as a PDF", async () => {
    const nurse = await registerNurse(identityApi);
    const admin = await createAdmin(identityApi);
    const req = await api().post("/certificate/request").set(bearer(nurse.token)).send({});

    // What AdminCertificate.jsx uploads: a jsPDF blob named Certificate_<name>.pdf.
    const pdf = Buffer.from(
      "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n",
      "latin1",
    );
    const issued = await api()
      .put(`/certificate/update/${req.body.data._id}`).set(bearer(admin.token))
      .attach("certificate", pdf, { filename: "Certificate_Test Nurse.pdf", contentType: "application/pdf" });
    expect(issued.status).toBe(200);
    expect(issued.body.data.certificate).toMatch(/^[^/]+\.pdf$/);

    const file = await identityApi().get(`/uploads/${issued.body.data.certificate}`);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toMatch(/^application\/pdf/);
  });
});

describe("authentication", () => {
  it("rejects missing and forged tokens", async () => {
    expect((await api().get("/complaint/all")).status).toBe(401);
    expect((await api().get("/complaint/all").set(bearer("forged.token.here"))).status).toBe(401);
  });

  it("serves the shared health check and JSON 404s", async () => {
    expect((await api().get("/healthz")).body.status).toBe("ok");
    expect((await api().get("/home/me")).status).toBe(404); // not this service's route
  });
});

describe("/certificate/allRequests scoping", () => {
  it("shows a nurse only her own requests; an admin all", async () => {
    const [n1, n2, admin] = await Promise.all([registerNurse(identityApi), registerNurse(identityApi), createAdmin(identityApi)]);
    const r1 = (await api().post("/certificate/request").set(bearer(n1.token)).send({})).body.data;
    const r2 = (await api().post("/certificate/request").set(bearer(n2.token)).send({})).body.data;

    const list = async (who) => (await api().get("/certificate/allRequests").set(bearer(who.token))).body.map((r) => r._id);
    expect(await list(n1)).toEqual([r1._id]);
    expect(await list(n2)).toEqual([r2._id]);
    expect((await list(admin)).sort()).toEqual([r1._id, r2._id].sort());
  });
});

describe("/ratings/getreviews scoping", () => {
  it("needs a login; a nurse sees only reviews about herself, staff see all", async () => {
    const [h1, h2, asha, other] = await Promise.all([
      registerRecruiter(identityApi, "hospital"),
      registerRecruiter(identityApi, "hospital"),
      registerNurse(identityApi),
      registerNurse(identityApi),
    ]);
    await api().post("/ratings/create").set(bearer(h1.token)).send({ nurse: asha.id, rating: 5 });
    await api().post("/ratings/create").set(bearer(h2.token)).send({ nurse: other.id, rating: 3 });

    expect((await api().get("/ratings/getreviews")).status).toBe(401);

    const about = async (who) => (await api().get("/ratings/getreviews").set(bearer(who.token))).body.data.map((r) => r.nurse._id);
    expect(await about(asha)).toEqual([asha.id]);
    expect(await about(other)).toEqual([other.id]);
    // A hospital vetting applicants sees every nurse's reviews.
    expect((await about(h1)).sort()).toEqual([asha.id, other.id].sort());
  });
});
