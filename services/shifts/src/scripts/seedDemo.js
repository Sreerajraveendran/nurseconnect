/**
 * Seeds the shifts service's demo data - shift offers (with OTP),
 * confirmations and attendance - for the demo applications the monolith's
 * seeder created. Nurses are found by email and their applications through
 * the internal APIs; this service never reads another service's database.
 *
 * Like the other service seeders, run with --clean before the monolith
 * reseeds and again without it afterwards (`npm run seed:demo` at the root).
 */
import mongoose from "mongoose";
import { logger } from "@nurseconnect/common";
import env from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { accountsByEmail } from "../clients/identity.js";
import { applicationsOfNurses } from "../clients/jobs.js";
import Notification from "../modules/notifications/notifications.model.js";
import Confirmation from "../modules/confirmations/confirmations.model.js";
import Attendance from "../modules/attendance/attendance.model.js";

const DEMO_DOMAIN = "demo.nurseconnect.test";
const emailFor = (handle) => `${handle}@${DEMO_DOMAIN}`;
const NURSES = ["asha", "brian", "chitra", "daniel"];

/** The accepted demo applications, in the order the monolith seeded them. */
const ACCEPTED = [
  { job: "ICU Staff Nurse - Night Shift", nurse: "asha" },
  { job: "Paediatric Nurse - Day Shift", nurse: "chitra" },
  { job: "Home Care Nurse - Elderly Patient", nurse: "brian" },
];

const days = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

async function findDemoNurses() {
  const byEmail = await accountsByEmail(NURSES.map(emailFor));
  const nurses = {};
  for (const handle of NURSES) {
    const account = byEmail.get(emailFor(handle));
    if (account) nurses[handle] = String(account._id);
  }
  return nurses;
}

/** Deletes shift rows hanging off the current demo nurses' applications. */
async function clean(applications) {
  const applicationIds = applications.map((a) => a._id);
  const offers = await Notification.find({ notificationdata: { $in: applicationIds } }).select("_id");
  const offerIds = offers.map((o) => o._id);
  return {
    attendance: (await Attendance.deleteMany({ attendanceData: { $in: offerIds } })).deletedCount,
    confirmations: (await Confirmation.deleteMany({ notificationdata: { $in: applicationIds } }))
      .deletedCount,
    notifications: (await Notification.deleteMany({ _id: { $in: offerIds } })).deletedCount,
  };
}

async function seed(nurses, applications) {
  const handleOf = Object.fromEntries(Object.entries(nurses).map(([h, id]) => [id, h]));
  const accepted = ACCEPTED.map(({ job, nurse }) => {
    const application = applications.find(
      (a) => a.job?.title === job && handleOf[String(a.nurse?._id)] === nurse && a.accepted === "Accepted",
    );
    if (!application) {
      throw new Error(`Accepted demo application "${job}" / ${nurse} not found. Seed the monolith first.`);
    }
    return application;
  });

  const notifications = [];
  for (const [index, application] of accepted.entries()) {
    notifications.push(
      await Notification.create({
        notificationdata: application._id,
        description:
          "Your application has been accepted. Please share this OTP with the hospital when you report for the shift.",
        otp: 100_000 + Math.floor((index + 1) * 12_345) % 900_000,
        date: days(index + 2),
        accepted: true,
        read: index === 0 ? true : null,
        attendance: index === 0,
        report: false,
      }),
    );
  }

  const confirmations = [];
  for (const [index, application] of accepted.entries()) {
    confirmations.push(
      await Confirmation.create({
        notificationdata: application._id,
        confirms: index === 0 ? "Accepted" : "Pending",
        hidden: false,
      }),
    );
  }

  const attendance = [];
  for (const [index, notification] of notifications.entries()) {
    attendance.push(
      await Attendance.create({
        attendanceData: notification._id,
        attendance: index === 0,
        payment: index === 0,
      }),
    );
  }

  return {
    notifications: notifications.length,
    confirmations: confirmations.length,
    attendance: attendance.length,
  };
}

async function main() {
  if (env.isProduction) {
    logger.error("Refusing to seed demo data with NODE_ENV=production - these credentials are public.");
    process.exit(1);
  }

  await connectDatabase();

  const nurses = await findDemoNurses();
  const applications = Object.keys(nurses).length
    ? await applicationsOfNurses(Object.values(nurses))
    : [];

  const removed = await clean(applications);
  if (Object.values(removed).some(Boolean)) {
    logger.info(`Removed previous shifts demo data: ${JSON.stringify(removed)}`);
  }

  if (process.argv.includes("--clean")) {
    logger.info("Shifts demo data cleaned.");
  } else {
    logger.info(`Shifts demo data seeded: ${JSON.stringify(await seed(nurses, applications))}`);
  }

  await disconnectDatabase();
}

main().catch(async (error) => {
  logger.error("Shifts demo seed failed", error.message);
  await mongoose.connection.close(false).catch(() => {});
  process.exit(1);
});
