import { Router } from "express";
import { z } from "zod";
import validate from "../../middleware/validate.js";
import { otpLimiter } from "../../middleware/rateLimit.js";
import * as controller from "./verification.controller.js";

const email = z.string().trim().toLowerCase().email("Must be a valid email");

/**
 * Email OTP routes, mounted at /mail. Public because they run during signup,
 * but rate limited: sending mail costs money and the codes are guessable
 * targets.
 */
export const mailRouter = Router();

mailRouter.post(
  "/send-code",
  otpLimiter,
  validate({ body: z.object({ email }) }),
  controller.sendEmailCode,
);

mailRouter.post(
  "/verify-code",
  validate({
    body: z.object({
      email,
      code: z.string().trim().regex(/^\d{6}$/, "Code must be 6 digits"),
    }),
  }),
  controller.verifyEmailCode,
);

/** Phone validation proxy, mounted at /verif. */
export const phoneRouter = Router();

phoneRouter.get(
  "/validate-phone",
  otpLimiter,
  validate({
    query: z.object({
      phone: z.string().trim().min(4, "Phone number is required"),
      country_code: z.string().trim().max(2).optional(),
    }),
  }),
  controller.validatePhone,
);
