import mongoose from "mongoose";

/**
 * The two parties to a shift record, stored on it when it is created: the
 * nurse who applied and the hospital that posted the job ("owner"). They
 * never change, so keeping them here lets this service scope lists and route
 * realtime events from its own data instead of asking the jobs service on
 * every request. Records from before this change get them from
 * scripts/backfillParties.js.
 */
export const partyFields = {
  nurse: { type: mongoose.Schema.Types.ObjectId, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, index: true },
};

/** `{ nurse, owner }` as strings, from a record or an application. */
export function partiesOf(source) {
  return {
    nurse: source?.nurse ? String(source.nurse._id ?? source.nurse) : null,
    owner: source?.owner
      ? String(source.owner._id ?? source.owner)
      : source?.job?.user
        ? String(source.job.user._id ?? source.job.user)
        : null,
  };
}
