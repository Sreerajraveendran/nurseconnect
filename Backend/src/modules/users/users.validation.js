import { z } from "zod";
import { objectId } from "../../middleware/validate.js";
import { ROLES } from "../../middleware/authorize.js";

const email = z.string().trim().toLowerCase().email("Must be a valid email");
const password = z.string().min(8, "Password must be at least 8 characters");

export const idParam = z.object({ id: objectId });

/**
 * Registration accepts only `user` and `hospital`. Admin is deliberately absent:
 * if callers could pick their own role, self-registering as an admin would be a
 * single request away. Admins are created by the seed script.
 */
export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email,
  password,
  number: z.string().trim().optional(),
  location: z.string().trim().optional(),
  address: z.string().trim().optional(),
  role: z.enum([ROLES.USER, ROLES.HOSPITAL]).default(ROLES.USER),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
  role: z.enum([ROLES.USER, ROLES.HOSPITAL, ROLES.ADMIN]),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    email: email.optional(),
    number: z.string().trim().optional(),
    location: z.string().trim().optional(),
    address: z.string().trim().optional(),
  })
  .strict();

export const blockSchema = z.object({ block: z.boolean() });
