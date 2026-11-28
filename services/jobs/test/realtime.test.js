/** Jobs announces every application change to the nurse and the hospital. */
import { describe, expect, it } from "vitest";
import { resetEvents, subscribeEvents } from "@nurseconnect/common";
import { apply, bearer, createJob, registerNurse, registerRecruiter } from "../../identity/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const { api } = useSystem(["jobs"]);

describe("application events", () => {
  it("are published on apply, accept and disable", async () => {
    resetEvents();
    const events = [];
    await subscribeEvents(["jobs.*"], (event) => events.push(event));
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);

    const application = await apply(api, nurse.token, job._id);
    await api().patch(`/api/${application._id}/accepted`).set(bearer(hospital.token)).send({ accepted: "Accepted" });
    await api().patch(`/api/${application._id}/disabled`).set(bearer(hospital.token)).send({ disabled: false });
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(events).toHaveLength(3);
    for (const event of events) {
      expect(event).toMatchObject({ type: "jobs.application", id: application._id, nurse: nurse.id, owner: hospital.id });
    }
  });
});
