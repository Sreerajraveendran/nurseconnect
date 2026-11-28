/**
 * The jobs service's contract with other services: the internal job and
 * application lookups that payments and shifts call (moved here from the
 * monolith in Phase 4, contracts unchanged).
 */
import { describe, expect, it } from "vitest";
import { bearer, createJob, registerNurse, registerRecruiter } from "../../../Backend/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const { api, app } = useSystem(["jobs"]);
const internal = () => ({ "X-Internal-Token": process.env.INTERNAL_API_TOKEN });

describe("POST /internal/jobs/lookup", () => {
  it("returns jobs by id or owner with the public fields only", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const job = await createJob(api, hospital.token);

    const byId = await app("jobs").post("/internal/jobs/lookup").set(internal()).send({ ids: [job._id] });
    expect(byId.status).toBe(200);
    expect(byId.body.jobs).toEqual([
      { _id: job._id, title: job.title, location: job.location, salary: job.salary, date: job.date, user: hospital.id },
    ]);

    const byOwner = await app("jobs").post("/internal/jobs/lookup").set(internal()).send({ ownerIds: [hospital.id] });
    expect(byOwner.body.jobs.map((j) => j._id)).toEqual([job._id]);
    expect((await app("jobs").post("/internal/jobs/lookup").send({ ids: [job._id] })).status).toBe(404);
  });
});

describe("POST /internal/applications/lookup", () => {
  it("returns applications with job, recruiter and nurse, as shifts used to populate them", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);
    const application = (await api().post("/api/application").set(bearer(nurse.token)).send({ jobId: job._id })).body;

    const byId = await app("jobs").post("/internal/applications/lookup").set(internal()).send({ ids: [application._id] });
    expect(byId.status).toBe(200);
    const [found] = byId.body.applications;
    expect(found).toMatchObject({
      _id: application._id,
      accepted: "Pending",
      job: { _id: job._id, title: job.title, category: job.category, startingTime: job.startingTime, user: { _id: hospital.id } },
      nurse: { _id: nurse.id, email: nurse.email },
    });
    expect(Object.keys(found.job.user).sort()).toEqual(["_id", "email", "image", "name"].concat(found.job.user.location ? ["location"] : []).sort());
    expect(found.nurse.password).toBeUndefined();

    const byNurse = await app("jobs").post("/internal/applications/lookup").set(internal()).send({ nurseIds: [nurse.id] });
    expect(byNurse.body.applications.map((a) => a._id)).toEqual([application._id]);
    expect((await app("jobs").post("/internal/applications/lookup").send({ ids: [application._id] })).status).toBe(404);
  });
});
