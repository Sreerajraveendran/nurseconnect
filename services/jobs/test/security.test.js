/**
 * A hospital sees only applications (and counts) for the jobs it posted; a
 * nurse only her own; an admin all. Previously any hospital or recruiter got
 * every applicant on the platform, with phone numbers and emails.
 */
import { describe, expect, it } from "vitest";
import { apply, bearer, createAdmin, createJob, registerNurse, registerRecruiter } from "../../identity/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const { api } = useSystem(["jobs"]);

describe("applications are scoped to the caller", () => {
  it("lists and counts only the caller's own", async () => {
    const [h1, h2, recruiter, n1, n2, admin] = await Promise.all([
      registerRecruiter(api, "hospital"),
      registerRecruiter(api, "hospital"),
      registerRecruiter(api, "user"),
      registerNurse(api),
      registerNurse(api),
      createAdmin(api),
    ]);
    const j1 = await createJob(api, h1.token);
    const j2 = await createJob(api, h2.token);
    const a1 = await apply(api, n1.token, j1._id);
    const a2 = await apply(api, n2.token, j2._id);

    const list = async (who) => (await api().get("/api/allapplications").set(bearer(who.token))).body.data.map((a) => a._id);
    expect(await list(h1)).toEqual([a1._id]);
    expect(await list(h2)).toEqual([a2._id]);
    expect(await list(recruiter)).toEqual([]); // posted no jobs
    expect(await list(n1)).toEqual([a1._id]);
    expect((await list(admin)).sort()).toEqual([a1._id, a2._id].sort());

    const counts = async (who) => (await api().get("/api/application-counts").set(bearer(who.token))).body.map((c) => c.jobId);
    expect(await counts(h1)).toEqual([j1._id]);
    expect(await counts(h2)).toEqual([j2._id]);
    expect((await counts(admin)).sort()).toEqual([j1._id, j2._id].sort());
  });
});
