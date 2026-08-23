import ExperienceRequest from "./experience.model.js";
import ApiError from "../../utils/ApiError.js";
import pick from "../../utils/pick.js";

export function create(data) {
  return ExperienceRequest.create(data);
}

export function listAll() {
  return ExperienceRequest.find({})
    .populate("nurse", "name email phone image verified experience")
    .sort({ createdAt: -1 });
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
