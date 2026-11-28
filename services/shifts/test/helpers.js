import { useSystem } from "../../../test-support/system.js";

export {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
} from "../../../Backend/test/helpers.js";

/**
 * Shifts with the services it calls - jobs (applications with job,
 * recruiter and nurse) and identity - over real HTTP; see
 * test-support/system.js. `api` routes each path to its owner.
 */
export function useServices() {
  const { api, app, stop } = useSystem(["jobs", "shifts"]);
  return { api, shiftsApi: () => app("shifts"), stopJobs: () => stop("jobs") };
}
