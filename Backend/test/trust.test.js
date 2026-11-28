/**
 * Contract tests for /ratings, /complaint and /certificate - the modules that
 * become the trust service.
 */
import { describe, expect, it } from "vitest";
import {
  PNG,
  bearer,
  createAdmin,
  registerNurse,
  registerRecruiter,
  useTestApp,
} from "./helpers.js";

const { api } = useTestApp();

describe("/ratings", () => {
  it("lets staff review a nurse once; the list is public and populated", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);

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

    const list = await api().get("/ratings/getreviews");
    expect(list.status).toBe(200);
    expect(list.body.total).toEqual(list.body.data); // historic key
    expect(list.body.data[0]).toMatchObject({
      user: { _id: hospital.id, role: "hospital" },
      nurse: { _id: nurse.id },
    });
  });
});

describe("/complaint", () => {
  it("files complaints as the caller, with images, scoped by author", async () => {
    const nurse = await registerNurse(api);
    const user = await registerRecruiter(api, "user");
    const admin = await createAdmin(api);

    const byNurse = await api()
      .post("/complaint/create").set(bearer(nurse.token))
      .field("complaint", "Late payment").attach("images", PNG, "proof.png");
    expect(byNurse.status).toBe(201);
    expect(byNurse.body).toMatchObject({ success: true, message: "Complaint submitted successfully" });
    expect(byNurse.body.data).toMatchObject({ nurse: nurse.id, read: null });
    expect(byNurse.body.data.images[0]).toMatch(/^uploads\/.+\.png$/);
    expect((await api().get(`/${byNurse.body.data.images[0]}`)).status).toBe(200);

    await api().post("/complaint/create").set(bearer(user.token)).send({ complaint: "Rude staff" });

    const mine = await api().get("/complaint/all").set(bearer(nurse.token));
    expect(mine.body.data).toHaveLength(1);
    const all = await api().get("/complaint/all").set(bearer(admin.token));
    expect(all.body.data).toHaveLength(2);
    expect(all.body.data.find((c) => c.nurse)?.nurse).toMatchObject({ _id: nurse.id });

    const read = await api()
      .put(`/complaint/${byNurse.body.data._id}/read`).set(bearer(admin.token)).send({ read: true });
    expect(read.body).toMatchObject({ success: true, message: "Read status updated", data: { read: true } });
    expect((await api().put(`/complaint/${byNurse.body.data._id}/read`).set(bearer(nurse.token)).send({ read: true })).status)
      .toBe(403);
  });
});

describe("/certificate", () => {
  it("lets a nurse request and an admin issue an experience certificate", async () => {
    const nurse = await registerNurse(api);
    const admin = await createAdmin(api);

    const req = await api().post("/certificate/request").set(bearer(nurse.token)).send({ optionaldata: "2 years ICU" });
    expect(req.status).toBe(201);
    expect(req.body.data).toMatchObject({ nurse: nurse.id, email: nurse.email, optionaldata: "2 years ICU" });

    const list = await api().get("/certificate/allRequests").set(bearer(admin.token));
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body[0].nurse).toMatchObject({ _id: nurse.id });

    const issued = await api()
      .put(`/certificate/update/${req.body.data._id}`).set(bearer(admin.token))
      .attach("certificate", PNG, "cert.png");
    expect(issued.status).toBe(200);
    expect(issued.body).toMatchObject({ success: true, message: "Certificate updated successfully" });
    expect(issued.body.data.certificate).toMatch(/^[^/]+\.png$/);
    expect((await api().get(`/uploads/${issued.body.data.certificate}`)).status).toBe(200);

    expect((await api().put(`/certificate/update/${req.body.data._id}`).set(bearer(nurse.token))).status).toBe(403);
    const hospital = await registerRecruiter(api, "hospital");
    expect((await api().get("/certificate/allRequests").set(bearer(hospital.token))).status).toBe(403);
  });
});
