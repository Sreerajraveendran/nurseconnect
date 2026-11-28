/**
 * Contract tests for /job and /api, now served by the jobs service. The test
 * body is the monolith's, unchanged, run through the test-side gateway: the
 * recruiter on a job and the nurse on an application now come from the
 * identity service and must look exactly as populate() produced them.
 */
import { describe, expect, it } from "vitest";
import {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
} from "../../../Backend/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const { api } = useSystem(["jobs"]);

describe("/job", () => {
  it("lets a hospital post; the board is public and populated with the recruiter", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const job = await createJob(api, hospital.token);
    expect(job.user).toBe(hospital.id);
    expect(job.description).not.toContain("<script>");

    const list = await api().get("/job/alljobs");
    expect(list.status).toBe(200);
    expect(list.body.success).toBe(true);
    expect(list.body.data[0].user).toMatchObject({ _id: hospital.id, name: expect.any(String) });
    expect(list.body.data[0].user.password).toBeUndefined();

    const one = await api().get(`/job/job/${job._id}`);
    expect(one.body.data).toMatchObject({ _id: job._id, user: { _id: hospital.id } });
  });

  it("refuses posting by nurses and plain users", async () => {
    const nurse = await registerNurse(api);
    const user = await registerRecruiter(api, "user");
    expect((await api().post("/job/add").set(bearer(nurse.token)).send({})).status).toBe(403);
    expect((await api().post("/job/add").set(bearer(user.token)).send({})).status).toBe(403);
  });

  it("lets only the owner or an admin hide, and only an admin block", async () => {
    const owner = await registerRecruiter(api, "hospital");
    const other = await registerRecruiter(api, "hospital");
    const admin = await createAdmin(api);
    const job = await createJob(api, owner.token);

    const hide = await api().patch(`/job/${job._id}/hide`).set(bearer(owner.token)).send({ hidden: true });
    expect(hide.status).toBe(200);
    expect(hide.body).toMatchObject({ success: true, data: { hidden: true } });
    expect((await api().patch(`/job/${job._id}/hide`).set(bearer(other.token)).send({ hidden: false })).status)
      .toBe(403);
    expect((await api().patch(`/job/${job._id}/hide`).set(bearer(admin.token)).send({ hidden: false })).status)
      .toBe(200);

    expect((await api().put(`/job/block/${job._id}`).set(bearer(owner.token)).send({ blocked: true })).status)
      .toBe(403);
    const block = await api().put(`/job/block/${job._id}`).set(bearer(admin.token)).send({ blocked: true });
    expect(block.body.data.blocked).toBe(true);
  });
});

describe("/api - applications", () => {
  it("applies as the calling nurse and rejects duplicates", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);

    const application = await apply(api, nurse.token, job._id);
    expect(application).toMatchObject({
      accepted: "Pending",
      disabled: true,
      nurse: { _id: nurse.id, name: expect.any(String) },
      job: { _id: job._id, title: job.title },
    });

    const dup = await api().post("/api/application").set(bearer(nurse.token)).send({ jobId: job._id });
    expect(dup.status).toBe(409);
  });

  it("scopes the list to the nurse, and counts per job for staff", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const a = await registerNurse(api);
    const b = await registerNurse(api);
    const job = await createJob(api, hospital.token);
    await apply(api, a.token, job._id);
    await apply(api, b.token, job._id);

    const mine = await api().get("/api/allapplications").set(bearer(a.token));
    expect(mine.body.data).toHaveLength(1);
    const all = await api().get("/api/allapplications").set(bearer(hospital.token));
    expect(all.body.data).toHaveLength(2);
    expect(all.body.data[0].job.title).toBe(job.title);

    const counts = await api().get("/api/application-counts").set(bearer(hospital.token));
    expect(counts.status).toBe(200);
    expect(counts.body).toEqual([
      expect.objectContaining({ jobId: job._id, jobTitle: job.title, count: 2, user: hospital.id }),
    ]);
    expect((await api().get("/api/application-counts").set(bearer(a.token))).status).toBe(403);
  });

  it("lets only the job owner (or admin) accept or disable", async () => {
    const owner = await registerRecruiter(api, "hospital");
    const other = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, owner.token);
    const application = await apply(api, nurse.token, job._id);

    const accept = await api()
      .patch(`/api/${application._id}/accepted`).set(bearer(owner.token)).send({ accepted: "Accepted" });
    expect(accept.body).toMatchObject({ success: true, data: { accepted: "Accepted" } });

    const foreign = await api()
      .patch(`/api/${application._id}/accepted`).set(bearer(other.token)).send({ accepted: "Rejected" });
    expect(foreign.status).toBe(403);

    const disable = await api()
      .patch(`/api/${application._id}/disabled`).set(bearer(owner.token)).send({ disabled: false });
    expect(disable.body.data.disabled).toBe(false);
  });
});
