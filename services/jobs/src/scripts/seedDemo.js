/**
 * Seeds the jobs service's demo data - job postings and applications - for
 * the demo accounts the identity service's seeder created (found by email
 * through its internal API; this service never reads its database).
 *
 * Like the other service seeders, run with --clean before the identity
 * seeder recreates the accounts, and again without it afterwards. The root
 * `npm run seed:demo` runs every step in order. Shifts must clean *before*
 * this does: its clean finds shift rows through these applications.
 */
import mongoose from "mongoose";
import { logger } from "@nurseconnect/common";
import env from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { accountsByEmail } from "../clients/identity.js";
import Job from "../modules/jobs/jobs.model.js";
import Application from "../modules/applications/applications.model.js";

const DEMO_DOMAIN = "demo.nurseconnect.test";
const emailFor = (handle) => `${handle}@${DEMO_DOMAIN}`;
const HANDLES = ["stmary", "cityclinic", "rahul", "asha", "brian", "chitra", "daniel"];

const days = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const JOB_SPECS = [
  {
    owner: "stmary",
    title: "ICU Staff Nurse - Night Shift",
    category: "Critical Care",
    level: "Senior Level",
    salary: 2800,
    location: "Kochi, Kerala",
    coordinates: [9.9816, 76.2999],
    date: days(3),
    startingTime: "20:00",
    endingTime: "08:00",
    preferences: "Minimum 3 years ICU experience. Ventilator handling required.",
    description:
      "<p>We are looking for an experienced <strong>ICU staff nurse</strong> for night duty.</p>" +
      "<ul><li>Monitor critical patients and ventilator support</li>" +
      "<li>Administer medication per consultant instruction</li>" +
      "<li>Maintain hourly charting</li></ul>",
  },
  {
    owner: "stmary",
    title: "Post-Operative Ward Nurse",
    category: "Surgical",
    level: "Intermediate Level",
    salary: 2200,
    location: "Kochi, Kerala",
    coordinates: [9.9816, 76.2999],
    date: days(5),
    startingTime: "08:00",
    endingTime: "16:00",
    preferences: "Comfortable with wound dressing and drain management.",
    description:
      "<p>Day-shift cover for the post-operative recovery ward.</p>" +
      "<ul><li>Wound dressing and drain care</li><li>Vitals monitoring</li>" +
      "<li>Patient and family briefing</li></ul>",
  },
  {
    owner: "cityclinic",
    title: "Paediatric Nurse - Day Shift",
    category: "Paediatrics",
    level: "Intermediate Level",
    salary: 2000,
    location: "Thrissur, Kerala",
    coordinates: [10.5276, 76.2144],
    date: days(2),
    startingTime: "09:00",
    endingTime: "17:00",
    preferences: "Experience with infants and toddlers preferred.",
    description:
      "<p>Paediatric OPD and ward support at our Thrissur clinic.</p>" +
      "<ul><li>Immunisation support</li><li>Paediatric vitals and weight charting</li></ul>",
  },
  {
    owner: "cityclinic",
    title: "Home Care Nurse - Elderly Patient",
    category: "Home Care",
    level: "Beginner Level",
    salary: 1600,
    location: "Thrissur, Kerala",
    coordinates: [10.5276, 76.2144],
    date: days(7),
    startingTime: "07:00",
    endingTime: "19:00",
    preferences: "Long-duration shift. Malayalam speaking preferred.",
    description:
      "<p>Twelve-hour home care assignment for an elderly patient recovering from a hip replacement.</p>" +
      "<ul><li>Mobility assistance</li><li>Medication reminders</li><li>Daily progress notes</li></ul>",
  },
];

const APPLICATION_SPECS = [
  { job: 0, nurse: "asha", accepted: "Accepted", disabled: false },
  { job: 0, nurse: "brian", accepted: "Rejected", disabled: true },
  { job: 1, nurse: "chitra", accepted: "Pending", disabled: true },
  { job: 2, nurse: "chitra", accepted: "Accepted", disabled: false },
  { job: 2, nurse: "daniel", accepted: "Pending", disabled: true },
  { job: 3, nurse: "brian", accepted: "Accepted", disabled: false },
];

async function findDemoAccounts() {
  const byEmail = await accountsByEmail(HANDLES.map(emailFor));
  const accounts = {};
  for (const handle of HANDLES) {
    const account = byEmail.get(emailFor(handle));
    if (account) accounts[handle] = String(account._id);
  }
  return accounts;
}

/** Deletes jobs posted by, and applications from, the current demo accounts. */
async function clean(accounts) {
  const ids = Object.values(accounts);
  const jobs = await Job.find({ user: { $in: ids } }).select("_id");
  const jobIds = jobs.map((j) => j._id);
  return {
    applications: (
      await Application.deleteMany({ $or: [{ job: { $in: jobIds } }, { nurse: { $in: ids } }] })
    ).deletedCount,
    jobs: (await Job.deleteMany({ _id: { $in: jobIds } })).deletedCount,
  };
}

async function seed(a) {
  const missing = ["stmary", "cityclinic", "asha", "brian", "chitra", "daniel"].filter((h) => !a[h]);
  if (missing.length) {
    throw new Error(
      `Demo accounts not found (${missing.join(", ")}). Seed the identity service first: npm run seed:demo -w identity`,
    );
  }

  const jobs = [];
  for (const { owner, ...fields } of JOB_SPECS) {
    jobs.push(await Job.create({ ...fields, user: a[owner] }));
  }

  const applications = [];
  for (const spec of APPLICATION_SPECS) {
    applications.push(
      await Application.create({
        job: jobs[spec.job]._id,
        nurse: a[spec.nurse],
        accepted: spec.accepted,
        disabled: spec.disabled,
        appliedAt: days(-2),
      }),
    );
  }

  return { jobs: jobs.length, applications: applications.length };
}

async function main() {
  if (env.isProduction) {
    logger.error("Refusing to seed demo data with NODE_ENV=production - these credentials are public.");
    process.exit(1);
  }

  await connectDatabase();

  const accounts = await findDemoAccounts();
  const removed = await clean(accounts);
  if (Object.values(removed).some(Boolean)) {
    logger.info(`Removed previous jobs demo data: ${JSON.stringify(removed)}`);
  }

  if (process.argv.includes("--clean")) {
    logger.info("Jobs demo data cleaned.");
  } else {
    logger.info(`Jobs demo data seeded: ${JSON.stringify(await seed(accounts))}`);
  }

  await disconnectDatabase();
}

main().catch(async (error) => {
  logger.error("Jobs demo seed failed", error.message);
  await mongoose.connection.close(false).catch(() => {});
  process.exit(1);
});
