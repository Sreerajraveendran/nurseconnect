import Confirmation from "./confirmations.model.js";
import ApiError from "../../utils/ApiError.js";
import pick from "../../utils/pick.js";

const DEEP_POPULATE = {
  path: "notificationdata",
  populate: [
    { path: "job", populate: [{ path: "user", select: "name email image location" }] },
    { path: "nurse", select: "name email phone image verified" },
  ],
};

export function create(data) {
  return Confirmation.create(data);
}

export function listAll() {
  return Confirmation.find({}).populate(DEEP_POPULATE).sort({ createdAt: -1 });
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
