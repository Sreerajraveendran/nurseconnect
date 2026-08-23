import axios from "axios";
import asyncHandler from "../../utils/asyncHandler.js";
import ApiError from "../../utils/ApiError.js";
import env from "../../config/env.js";
import logger from "../../config/logger.js";
import { sendVerificationCode } from "./mailer.js";
import { issueCode, verifyCode } from "./otpStore.js";

export const sendEmailCode = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const code = issueCode(email);

  // The code itself is never logged - that would put it in plain text in the
  // log stream, which the previous implementation did.
  logger.info(`Issued verification code for ${email}`);

  await sendVerificationCode(email, code);
  res.status(200).json({ success: true, message: "Verification code sent." });
});

export const verifyEmailCode = asyncHandler(async (req, res) => {
  const { email, code } = req.body;
  const result = verifyCode(email, code);

  if (!result.ok) throw ApiError.badRequest(result.reason);

  res.status(200).json({ success: true, message: "Email verified successfully!" });
});

export const validatePhone = asyncHandler(async (req, res) => {
  if (!env.NUMVERIFY_ACCESS_KEY) {
    throw ApiError.serviceUnavailable("Phone validation is not configured");
  }

  const response = await axios.get("https://apilayer.net/api/validate", {
    params: {
      access_key: env.NUMVERIFY_ACCESS_KEY,
      number: req.query.phone,
      country_code: req.query.country_code ?? "",
      format: 1,
    },
    timeout: 10_000,
  });

  res.status(200).json(response.data);
});
