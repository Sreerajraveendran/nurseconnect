import rateLimit from "express-rate-limit";
import env from "../config/env.js";

const shared = {
  standardHeaders: true,
  legacyHeaders: false,
  // Rate limiting a local dev loop makes the app hard to work on.
  skip: () => !env.isProduction && process.env.RATE_LIMIT_IN_DEV !== "true",
  message: { success: false, message: "Too many requests, please try again later" },
};

/** Broad ceiling applied to the whole API. */
export const apiLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 1000,
});

/**
 * Tight limit for credential endpoints. Without this, the login route is an
 * open door for credential stuffing - unlimited guesses at no cost.
 */
export const authLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many attempts. Please wait 15 minutes and try again.",
  },
});

/** OTP sending is billable and abusable; keep it scarce. */
export const otpLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Verification code limit reached. Please try again later.",
  },
});
