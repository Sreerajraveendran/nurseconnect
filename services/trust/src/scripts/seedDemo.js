/**
 * Seeds the trust service's demo data (reviews, complaints, certificate
 * requests) against the demo accounts that the identity service's seeder
 * created. Accounts are found by email through the identity service - this
 * service never reads the identity database.
 *
 * Because the identity seeder recreates the accounts with new ids, run the
 * three steps in this order (the root `npm run seed:demo` does exactly this):
 *
 *   npm run seed:demo -w trust -- --clean   remove trust demo rows for the current accounts
 *   npm run seed:demo -w identity           recreate the accounts
 *   npm run seed:demo -w trust              seed trust demo rows for the new accounts
 */
import mongoose from "mongoose";
import { logger } from "@nurseconnect/common";
import env from "../config/env.js";
import storage from "../config/storage.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { lookupAccounts } from "../clients/identity.js";
import Review from "../modules/reviews/reviews.model.js";
import Complaint from "../modules/complaints/complaints.model.js";
import ExperienceRequest from "../modules/experience/experience.model.js";

const DEMO_DOMAIN = "demo.nurseconnect.test";
const emailFor = (handle) => `${handle}@${DEMO_DOMAIN}`;
const HANDLES = ["stmary", "cityclinic", "rahul", "asha", "brian", "chitra", "daniel"];

/** Demo accounts by handle, as `{ id }`, for whichever ones currently exist. */
async function findDemoAccounts() {
  const { byEmail } = await lookupAccounts({ emails: HANDLES.map(emailFor) });
  const accounts = {};
  for (const handle of HANDLES) {
    const account = byEmail.get(emailFor(handle));
    if (account) accounts[handle] = { id: account._id };
  }
  return accounts;
}

/** Deletes trust rows that belong to the current demo accounts. */
async function clean(accounts) {
  const ids = Object.values(accounts).map((a) => a.id);
  const removed = {
    reviews: (await Review.deleteMany({ $or: [{ user: { $in: ids } }, { nurse: { $in: ids } }] }))
      .deletedCount,
    complaints: (
      await Complaint.deleteMany({ $or: [{ user: { $in: ids } }, { nurse: { $in: ids } }] })
    ).deletedCount,
    certificateRequests: (
      await ExperienceRequest.deleteMany({
        $or: [{ nurse: { $in: ids } }, { email: new RegExp(`@${DEMO_DOMAIN.replace(/\./g, "\\.")}$`) }],
      })
    ).deletedCount,
  };
  return removed;
}

async function seed(a) {
  const missing = ["stmary", "cityclinic", "rahul", "asha", "brian", "chitra"].filter((h) => !a[h]);
  if (missing.length) {
    throw new Error(
      `Demo accounts not found (${missing.join(", ")}). Seed the identity service first: ` +
        "npm run seed:demo -w identity",
    );
  }

  const created = {};
  created.reviews = (
    await Review.create([
      {
        user: a.stmary.id,
        nurse: a.asha.id,
        rating: 5,
        review: "Excellent ICU handover and very thorough charting. Would book again.",
      },
      {
        user: a.cityclinic.id,
        nurse: a.brian.id,
        rating: 4,
        review: "Punctual and patient with the family. Good communication throughout.",
      },
      {
        user: a.rahul.id,
        nurse: a.chitra.id,
        rating: 5,
        review: "Wonderful with our toddler. Calm and reassuring.",
      },
    ])
  ).length;

  created.complaints = (
    await Complaint.create([
      {
        complaint:
          "The shift timing shown on the posting did not match what we were told on arrival.",
        nurse: a.brian.id,
        images: [],
        read: null,
      },
      {
        complaint: "Payment for the 14th shift is still showing as processing after a week.",
        user: a.rahul.id,
        images: [],
        read: true,
      },
    ])
  ).length;

  created.certificateRequests = (
    await ExperienceRequest.create([
      {
        nurse: a.asha.id,
        email: emailFor("asha"),
        optionaldata: "Requesting an experience certificate covering Jan-Jun for a visa application.",
        // Left pending on purpose: an admin issues it from the Certificates
        // page ("Send"), which generates the real PDF with the tenure dates
        // and shift totals. A placeholder file here only hid that flow.
      },
      {
        nurse: a.chitra.id,
        email: emailFor("chitra"),
        optionaldata: "Needed for a paediatric specialisation course application.",
      },
    ])
  ).length;

  return created;
}

/** Removes the placeholder SVG certificate earlier versions of this seeder stored. */
async function removeLegacyPlaceholder() {
  for (const key of await storage.listKeys("demo-asha-experience")) await storage.removeObject(key);
}

async function main() {
  if (env.isProduction) {
    logger.error("Refusing to seed demo data with NODE_ENV=production - these credentials are public.");
    process.exit(1);
  }

  await connectDatabase();
  await storage.init();

  const accounts = await findDemoAccounts();
  const removed = await clean(accounts);
  await removeLegacyPlaceholder();
  if (Object.values(removed).some(Boolean)) {
    logger.info(`Removed previous trust demo data: ${JSON.stringify(removed)}`);
  }

  if (process.argv.includes("--clean")) {
    logger.info("Trust demo data cleaned.");
  } else {
    const created = await seed(accounts);
    logger.info(`Trust demo data seeded: ${JSON.stringify(created)}`);
  }

  await disconnectDatabase();
}

main().catch(async (error) => {
  logger.error("Trust demo seed failed", error.message);
  await mongoose.connection.close(false).catch(() => {});
  process.exit(1);
});
