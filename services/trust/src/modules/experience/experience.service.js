import ExperienceRequest from "./experience.model.js";
import { ApiError, pick } from "@nurseconnect/common";
import { attachAccounts } from "../../clients/identity.js";

export function create(data) {
  return ExperienceRequest.create(data);
}

/** `nurse`: only that nurse's requests; omitted = all. */
export async function listAll({ nurse } = {}) {
  const requests = await ExperienceRequest.find(nurse ? { nurse } : {}).sort({ createdAt: -1 });
  return attachAccounts(requests, [
    // createdAt: the certificate PDF's tenure starts at the nurse's join date
    // (the original app populated the whole nurse; the narrowed field list
    // had dropped it, printing "Invalid Date").
    { path: "nurse", kind: "nurses", select: "name email phone image verified experience createdAt" },
  ]);
}

/**
 * Issues the certificate against a request. `certificate` is set by the
 * controller from the upload result, never taken from the request body.
 */
export async function update(id, updates) {
  const allowed = pick(updates, ["optionaldata", "certificate"]);

  const request = await ExperienceRequest.findByIdAndUpdate(id, allowed, {
    new: true,
    runValidators: true,
  });
  if (!request) throw ApiError.notFound("Certificate request not found");
  return request;
}
