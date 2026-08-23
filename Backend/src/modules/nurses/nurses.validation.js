import { z } from "zod";
import { objectId } from "../../middleware/validate.js";

const email = z.string().trim().toLowerCase().email("Must be a valid email");

export const idParam = z.object({ id: objectId });

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email,
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().trim().min(1, "Phone is required"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

/**
 * The nurse-editable profile surface, stated explicitly.
 *
 * `.strict()` makes an unexpected key a 400 rather than a silent no-op, so an
 * attempt to smuggle `verified` or `blocked` through this endpoint is rejected
 * loudly instead of being quietly dropped.
 */
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    about: z.string().optional(),
    experience: z.string().optional(),
    SSLCmark: z.string().optional(),
    SSLCschool: z.string().optional(),
    HSmark: z.string().optional(),
    HSschool: z.string().optional(),
    Nursingmark: z.string().optional(),
    Nursingcollege: z.string().optional(),
    // Multipart form fields arrive as strings; accept either shape.
    softskill: z.union([z.array(z.string()), z.string()]).optional(),
    registered: z.coerce.boolean().optional(),
  })
  .strict();

export const verifySchema = z.object({ verified: z.boolean() });
export const blockSchema = z.object({ blocked: z.boolean() });
export const agreementSchema = z.object({ agreement: z.boolean() });
