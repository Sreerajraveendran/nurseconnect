/**
 * Seeds the payments service's demo data (payment history) against the demo
 * accounts and jobs the identity and jobs seeders created, found by email and owner
 * through the internal APIs - never by reading another service's database.
 *
 * Like the other service seeders, run with --clean before identity reseeds and
 * again without it afterwards; the root `npm run seed:demo` does both.
 */
import mongoose from "mongoose";
import { logger } from "@nurseconnect/common";
import env from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { accountsByEmail } from "../clients/identity.js";
import { jobsByOwners } from "../clients/jobs.js";
import Payment from "../modules/payments/payments.model.js";

const DEMO_DOMAIN = "demo.nurseconnect.test";
const emailFor = (handle) => `${handle}@${DEMO_DOMAIN}`;
const HANDLES = ["stmary", "cityclinic", "rahul", "asha", "brian", "chitra", "daniel"];

async function findDemoAccounts() {
  const byEmail = await accountsByEmail(HANDLES.map(emailFor));
  const accounts = {};
  for (const handle of HANDLES) {
    const account = byEmail.get(emailFor(handle));
    if (account) accounts[handle] = { id: String(account._id) };
  }
  return accounts;
}

async function clean(accounts) {
  const ids = Object.values(accounts).map((a) => a.id);
  const { deletedCount } = await Payment.deleteMany({
    $or: [
      { user: { $in: ids } },
      { nurse: { $in: ids } },
      // Seeded intents are recognisable on their own, even if the accounts
      // were already recreated with new ids.
      { paymentIntentId: /^pi_demo_seeded_/ },
    ],
  });
  return { payments: deletedCount };
}

async function seed(a) {
  const missing = ["stmary", "cityclinic", "asha", "brian"].filter((h) => !a[h]);
  if (missing.length) {
    throw new Error(
      `Demo accounts not found (${missing.join(", ")}). Seed identity and jobs first: npm run seed:demo -w identity && npm run seed:demo -w jobs`,
    );
  }

  const jobs = await jobsByOwners([a.stmary.id, a.cityclinic.id]);
  const jobTitled = (title) => {
    const job = jobs.find((j) => j.title === title);
    if (!job) throw new Error(`Demo job "${title}" not found. Seed the jobs service first.`);
    return String(job._id);
  };

  // Local records only: these ids do not exist in Stripe, so the payment
  // history screen has content but "sync status" will not resolve them.
  const created = await Payment.create([
    {
      user: a.stmary.id,
      job: jobTitled("ICU Staff Nurse - Night Shift"),
      nurse: a.asha.id,
      amount: 2800,
      currency: "inr",
      paymentIntentId: "pi_demo_seeded_0001",
      status: "succeeded",
    },
    {
      user: a.cityclinic.id,
      job: jobTitled("Home Care Nurse - Elderly Patient"),
      nurse: a.brian.id,
      amount: 1600,
      currency: "inr",
      paymentIntentId: "pi_demo_seeded_0002",
      status: "processing",
    },
  ]);
  return { payments: created.length };
}

async function main() {
  if (env.isProduction) {
    logger.error("Refusing to seed demo data with NODE_ENV=production - these credentials are public.");
    process.exit(1);
  }

  await connectDatabase();

  const accounts = await findDemoAccounts();
  const removed = await clean(accounts);
  if (removed.payments) logger.info(`Removed previous payments demo data: ${JSON.stringify(removed)}`);

  if (process.argv.includes("--clean")) {
    logger.info("Payments demo data cleaned.");
  } else {
    logger.info(`Payments demo data seeded: ${JSON.stringify(await seed(accounts))}`);
  }

  await disconnectDatabase();
}

main().catch(async (error) => {
  logger.error("Payments demo seed failed", error.message);
  await mongoose.connection.close(false).catch(() => {});
  process.exit(1);
});
