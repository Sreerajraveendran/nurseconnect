/**
 * One-off: fills in `nurse` and `owner` on shift records created before those
 * fields were stored, so lists can be scoped and realtime events routed from
 * this service's own data. Offers and confirmations get them from their
 * application (jobs service); attendance from its offer. Safe to re-run: only
 * records still missing either field are touched.
 *
 *   docker compose exec shifts npm run backfill:parties
 */
import mongoose from "mongoose";
import { logger } from "@nurseconnect/common";
import { applicationsFor } from "../clients/jobs.js";
import { partiesOf } from "../modules/parties.js";
import Notification from "../modules/notifications/notifications.model.js";
import Confirmation from "../modules/confirmations/confirmations.model.js";
import Attendance from "../modules/attendance/attendance.model.js";

const MISSING = { $or: [{ nurse: { $exists: false } }, { owner: { $exists: false } }, { nurse: null }, { owner: null }] };

async function fromApplications(Model) {
  const records = await Model.find(MISSING).select("notificationdata").lean();
  if (!records.length) return { updated: 0, unresolved: 0 };

  const ids = [...new Set(records.map((r) => String(r.notificationdata)))];
  const applications = await applicationsFor({ ids });
  const byId = new Map(applications.map((a) => [String(a._id), partiesOf(a)]));

  let updated = 0;
  for (const record of records) {
    const parties = byId.get(String(record.notificationdata));
    if (!parties?.nurse || !parties?.owner) continue;
    await Model.updateOne({ _id: record._id }, { $set: parties });
    updated += 1;
  }
  return { updated, unresolved: records.length - updated };
}

async function fromOffers() {
  const records = await Attendance.find(MISSING).select("attendanceData").lean();
  let updated = 0;
  for (const record of records) {
    const offer = await Notification.findById(record.attendanceData).select("nurse owner").lean();
    const parties = partiesOf(offer);
    if (!parties.nurse || !parties.owner) continue;
    await Attendance.updateOne({ _id: record._id }, { $set: parties });
    updated += 1;
  }
  return { updated, unresolved: records.length - updated };
}

/** Offers first: attendance takes its parties from them. */
export async function backfillParties() {
  return {
    notifications: await fromApplications(Notification),
    confirmations: await fromApplications(Confirmation),
    attendances: await fromOffers(),
  };
}

// CLI entry point (skipped when imported by tests).
if (process.argv[1]?.endsWith("backfillParties.js")) {
  const { connectDatabase, disconnectDatabase } = await import("../config/db.js");
  connectDatabase()
    .then(backfillParties)
    .then(async (report) => {
      logger.info(`Backfilled parties: ${JSON.stringify(report)}`);
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (error) => {
      logger.error("Backfill failed", error.message);
      await mongoose.connection.close(false).catch(() => {});
      process.exit(1);
    });
}
