/**
 * Creates or promotes the platform administrator.
 *
 * The application previously had no admin principal at all - the admin panel was
 * reachable by anyone and no role existed to check against. Admins are made here
 * rather than through a public endpoint, so nobody can self-register as one.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run seed:admin -w backend
 */
import env from "../config/env.js";
import logger from "../config/logger.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import User from "../modules/users/users.model.js";
import { ROLES } from "../middleware/authorize.js";

async function seedAdmin() {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    logger.error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set (in Backend/.env or inline) to seed an admin",
    );
    process.exit(1);
  }

  await connectDatabase();

  const existing = await User.findOne({ email: env.ADMIN_EMAIL }).select("+password");

  if (existing) {
    existing.role = ROLES.ADMIN;
    existing.block = false;
    // Assigning triggers the model's hashing hook.
    existing.password = env.ADMIN_PASSWORD;
    await existing.save();

    logger.info(`Promoted existing account to admin: ${env.ADMIN_EMAIL}`);
  } else {
    await User.create({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      role: ROLES.ADMIN,
    });

    logger.info(`Created admin: ${env.ADMIN_EMAIL}`);
  }

  await disconnectDatabase();
}

seedAdmin().catch(async (error) => {
  logger.error("Admin seed failed", error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
