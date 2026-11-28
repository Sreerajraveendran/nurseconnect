import Confirmation from "./confirmations.model.js";
import { ApiError, attachRefs, pick } from "@nurseconnect/common";
import { APPLICATION_FIELDS, NURSE_FIELDS, applicationsLoader } from "../../clients/jobs.js";

/** The confirmed application, with job, recruiter and nurse (jobs module). */
const APPLICATION_REF = {
  path: "notificationdata",
  select: APPLICATION_FIELDS,
  load: applicationsLoader(NURSE_FIELDS.offer),
};

export function create(data) {
  return Confirmation.create(data);
}

/** `applicationIds`: only confirmations on these applications; null = all. */
export async function listAll({ applicationIds } = {}) {
  const filter = applicationIds ? { notificationdata: { $in: applicationIds } } : {};
  const confirmations = await Confirmation.find(filter).sort({ createdAt: -1 });
  return attachRefs(confirmations, [APPLICATION_REF]);
}

export async function update(id, updates) {
  const allowed = pick(updates, ["confirms", "hidden"]);
  const confirmation = await Confirmation.findByIdAndUpdate(id, allowed, {
    new: true,
    runValidators: true,
  });
  if (!confirmation) throw ApiError.notFound("Confirmation not found");
  return confirmation;
}
