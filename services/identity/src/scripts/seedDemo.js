/**
 * Seeds a coherent set of demo accounts and data for local development.
 *
 *   npm run seed:demo            create (or re-create) the demo dataset
 *   npm run seed:demo -- --clean remove it and exit
 *
 * Every seeded account uses the DEMO_DOMAIN below, and every seeded record is
 * reachable from one of those accounts. That marker is what makes the script
 * idempotent: a re-run deletes only demo-owned rows before recreating them, so
 * it can be run repeatedly without touching real data.
 *
 * Refuses to run against NODE_ENV=production - these are published credentials.
 */
import mongoose from "mongoose";

import env from "../config/env.js";
import { logger, ROLES } from "@nurseconnect/common";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { publicPath } from "../middleware/upload.js";
import storage from "../config/storage.js";

import User from "../modules/users/users.model.js";
import Nurse from "../modules/nurses/nurses.model.js";

const DEMO_DOMAIN = "demo.nurseconnect.test";
const DEMO_PASSWORD = "Demo@12345";
const emailFor = (handle) => `${handle}@${DEMO_DOMAIN}`;
const demoEmail = new RegExp(`@${DEMO_DOMAIN.replace(/\./g, "\\.")}$`, "i");

/**
 * Generated media, written to storage (disk or S3) in one batch after the
 * records are built - keeps the many synchronous call sites below unchanged.
 */
const pendingMedia = new Map();

function queueMedia(filename, svg) {
  pendingMedia.set(filename, svg);
  return filename;
}

async function flushMedia() {
  await Promise.all(
    [...pendingMedia].map(([key, svg]) =>
      storage.putObject(key, Buffer.from(svg, "utf8"), "image/svg+xml"),
    ),
  );
  const count = pendingMedia.size;
  pendingMedia.clear();
  return count;
}

// ---------------------------------------------------------------- avatars

const PALETTE = ["#2563eb", "#0d9488", "#7c3aed", "#db2777", "#ea580c", "#4f46e5"];

/**
 * Writes a small SVG avatar so seeded profiles render as something real.
 *
 * SVG is safe here because it is never an accepted *upload* type - the upload
 * filter allows only jpeg/png/webp/gif/pdf - so nothing a user submits can
 * reach this path.
 */
function writeAvatar(slug, label, colorIndex) {
  const color = PALETTE[colorIndex % PALETTE.length];
  const initials = label
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-label="${initials}">
  <rect width="256" height="256" fill="${color}"/>
  <text x="50%" y="50%" dy="0.35em" text-anchor="middle"
        font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="104"
        font-weight="600" fill="#ffffff">${initials}</text>
</svg>`;

  return queueMedia(`demo-${slug}.svg`, svg);
}

function writeCertificate(slug, title, holder) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="640" viewBox="0 0 900 640">
  <rect width="900" height="640" fill="#f8fafc"/>
  <rect x="24" y="24" width="852" height="592" fill="#ffffff" stroke="#0f766e" stroke-width="6"/>
  <text x="450" y="180" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#0f172a">${title}</text>
  <text x="450" y="250" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#475569">This is to certify that</text>
  <text x="450" y="330" text-anchor="middle" font-family="Georgia, serif" font-size="46" font-weight="bold" fill="#0f766e">${holder}</text>
  <text x="450" y="400" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#475569">has completed the requirements described above.</text>
  <text x="450" y="560" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="#94a3b8">SAMPLE - seeded demo data, not a real certificate</text>
</svg>`;

  return queueMedia(`demo-${slug}.svg`, svg);
}

// ------------------------------------------------------------------ clean

/**
 * Removes previously seeded data, walking outward from the demo accounts so
 * dependent rows go with them. Nothing outside that graph is touched.
 */
async function clean() {
  const users = await User.find({ email: demoEmail }).select("_id");
  const nurses = await Nurse.find({ email: demoEmail }).select("_id");

  const userIds = users.map((u) => u._id);
  const nurseIds = nurses.map((n) => n._id);

  const removed = {};
  const record = async (label, promise) => {
    removed[label] = (await promise).deletedCount ?? 0;
  };

  // Jobs, applications, shift records, payments and trust records belong to
  // their services, whose own seeders clean them up before this one runs.
  await record("nurses", Nurse.deleteMany({ _id: { $in: nurseIds } }));
  await record("users", User.deleteMany({ _id: { $in: userIds } }));

  // Generated media is regenerated on every run.
  let files = 0;
  for (const key of await storage.listKeys("demo-")) {
    if (key.endsWith(".svg")) {
      await storage.removeObject(key);
      files += 1;
    }
  }
  removed.mediaFiles = files;

  return removed;
}

// ------------------------------------------------------------------- seed

const ACCOUNTS = {
  admin: {
    handle: "admin",
    name: "Platform Admin",
    role: ROLES.ADMIN,
    number: "9000000001",
    location: "Kochi, Kerala",
    address: "NurseConnect HQ, Infopark, Kochi",
  },
  stmary: {
    handle: "stmary",
    name: "St. Mary Hospital",
    role: ROLES.HOSPITAL,
    number: "9000000002",
    location: "Kochi, Kerala",
    address: "MG Road, Ernakulam, Kochi 682011",
  },
  cityclinic: {
    handle: "cityclinic",
    name: "City Care Clinic",
    role: ROLES.HOSPITAL,
    number: "9000000003",
    location: "Thrissur, Kerala",
    address: "Round South, Thrissur 680001",
  },
  rahul: {
    handle: "rahul",
    name: "Rahul Menon",
    role: ROLES.USER,
    number: "9000000004",
    location: "Kochi, Kerala",
    address: "Panampilly Nagar, Kochi 682036",
  },
};

/** How long ago each demo nurse joined, in months (see the backdating in seed()). */
const DEMO_TENURE_MONTHS = { asha: 10, brian: 7, chitra: 5, daniel: 2 };

const NURSES = [
  {
    handle: "asha",
    name: "Asha Nair",
    phone: "9812300001",
    address: "Kaloor, Kochi",
    about: "Critical-care nurse with ICU and post-operative recovery experience.",
    experience: "6 years",
    softskill: ["ICU", "Patient monitoring", "Malayalam", "English"],
    Nursingcollege: "Govt. College of Nursing, Kottayam",
    Nursingmark: "82%",
    HSschool: "St. Teresa's HSS, Ernakulam",
    HSmark: "78%",
    SSLCschool: "St. Teresa's HSS, Ernakulam",
    SSLCmark: "85%",
    verified: true,
    registered: true,
    agreement: true,
  },
  {
    handle: "brian",
    name: "Brian Thomas",
    phone: "9812300002",
    address: "Thrissur Town",
    about: "Geriatric and home-care nurse, comfortable with long-duration shifts.",
    experience: "3 years",
    softskill: ["Elder care", "Physiotherapy support", "English"],
    Nursingcollege: "Amala Institute of Nursing, Thrissur",
    Nursingmark: "76%",
    HSschool: "Model HSS, Thrissur",
    HSmark: "71%",
    SSLCschool: "Model HSS, Thrissur",
    SSLCmark: "74%",
    verified: true,
    registered: true,
    agreement: true,
  },
  {
    handle: "chitra",
    name: "Chitra Pillai",
    phone: "9812300003",
    address: "Aluva, Kochi",
    about: "Paediatric nurse, neonatal ward background.",
    experience: "4 years",
    softskill: ["Paediatrics", "Neonatal care", "Hindi", "Malayalam"],
    Nursingcollege: "Lisie College of Nursing, Kochi",
    Nursingmark: "88%",
    HSschool: "SNDP HSS, Aluva",
    HSmark: "80%",
    SSLCschool: "SNDP HSS, Aluva",
    SSLCmark: "83%",
    verified: true,
    registered: true,
    agreement: false,
  },
  {
    // Deliberately unverified: gives the admin console something to action.
    handle: "daniel",
    name: "Daniel Varghese",
    phone: "9812300004",
    address: "Kakkanad, Kochi",
    about: "Recently qualified general nurse looking for first placement.",
    experience: "fresher",
    softskill: ["General ward", "English"],
    Nursingcollege: "MOSC College of Nursing, Kolenchery",
    Nursingmark: "69%",
    HSschool: "Bhavans Vidya Mandir, Kochi",
    HSmark: "72%",
    SSLCschool: "Bhavans Vidya Mandir, Kochi",
    SSLCmark: "77%",
    verified: false,
    registered: true,
    agreement: false,
  },
];

async function seed() {
  const created = {};

  // --- accounts ----------------------------------------------------------
  const users = {};
  let colorIndex = 0;

  for (const [key, spec] of Object.entries(ACCOUNTS)) {
    const image = writeAvatar(spec.handle, spec.name, colorIndex++);
    users[key] = await User.create({
      name: spec.name,
      email: emailFor(spec.handle),
      password: DEMO_PASSWORD,
      role: spec.role,
      number: spec.number,
      location: spec.location,
      address: spec.address,
      // Recruiter images are stored rooted; the frontend renders `${BASE}${image}`.
      image: publicPath(image),
      verify: true,
    });
  }
  created.users = Object.keys(users).length;

  const nurses = {};
  for (const spec of NURSES) {
    const avatar = writeAvatar(spec.handle, spec.name, colorIndex++);
    const nursingCert = writeCertificate(
      `${spec.handle}-nursing`,
      "Diploma in General Nursing",
      spec.name,
    );

    const { handle, ...fields } = spec;
    nurses[handle] = await Nurse.create({
      ...fields,
      email: emailFor(handle),
      password: DEMO_PASSWORD,
      // Nurse media is stored as a bare filename; the frontend prepends /uploads/.
      image: avatar,
      Nursingcertificate: nursingCert,
      HScertificate: writeCertificate(`${handle}-hs`, "Higher Secondary Certificate", spec.name),
      SSLCcertificate: writeCertificate(`${handle}-sslc`, "SSLC Certificate", spec.name),
    });
  }
  created.nurses = Object.keys(nurses).length;

  // Backdate when each nurse joined. The experience certificate states the
  // tenure "from <joined> to <requested>", so a join date of today would make
  // every demo certificate cover a single day. Written through the raw
  // collection because Mongoose's timestamps overwrite createdAt on save.
  for (const [handle, monthsAgo] of Object.entries(DEMO_TENURE_MONTHS)) {
    if (!nurses[handle]) continue;
    const joined = new Date();
    joined.setMonth(joined.getMonth() - monthsAgo);
    await Nurse.collection.updateOne({ _id: nurses[handle]._id }, { $set: { createdAt: joined } });
  }

  // Job postings and applications are seeded by the jobs service
  // (services/jobs); shift records, payments and trust records by theirs.

  return { created, users, nurses };
}

// ------------------------------------------------------------------- main

function table(rows) {
  const width = Math.max(...rows.map(([label]) => label.length));
  return rows.map(([label, value]) => `  ${label.padEnd(width)}  ${value}`).join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const cleanOnly = args.includes("--clean");

  if (env.isProduction) {
    logger.error(
      "Refusing to seed demo data with NODE_ENV=production - these credentials are public.",
    );
    process.exit(1);
  }

  await connectDatabase();
  await storage.init();

  const removed = await clean();
  const removedTotal = Object.values(removed).reduce((sum, n) => sum + n, 0);
  if (removedTotal > 0) {
    logger.info(`Removed previous demo data: ${JSON.stringify(removed)}`);
  }

  if (cleanOnly) {
    logger.info("Demo data cleaned.");
    await disconnectDatabase();
    return;
  }

  const { created } = await seed();
  created.mediaFiles = await flushMedia();

  const accountRows = [
    ["admin", emailFor("admin"), "Platform Admin"],
    ["hospital", emailFor("stmary"), "St. Mary Hospital"],
    ["hospital", emailFor("cityclinic"), "City Care Clinic"],
    ["user", emailFor("rahul"), "Rahul Menon"],
    ...NURSES.map((n) => ["nurse", emailFor(n.handle), n.name]),
  ];

  const roleWidth = Math.max(...accountRows.map(([role]) => role.length));
  const emailWidth = Math.max(...accountRows.map(([, email]) => email.length));

  console.log(`
Demo data seeded.

Records created:
${table(Object.entries(created).map(([k, v]) => [k, String(v)]))}

Accounts (password for all: ${DEMO_PASSWORD}):
${accountRows
  .map(([role, email, name]) => `  ${role.padEnd(roleWidth)}  ${email.padEnd(emailWidth)}  ${name}`)
  .join("\n")}

Sign in at the role's usual entry point - the admin console lives at /Admin.
Re-run this script any time to reset the dataset; pass --clean to remove it.
`);

  await disconnectDatabase();
}

main().catch(async (error) => {
  logger.error("Demo seed failed", error);
  await mongoose.connection.close(false).catch(() => {});
  process.exit(1);
});
