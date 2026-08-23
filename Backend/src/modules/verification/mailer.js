import nodemailer from "nodemailer";
import env from "../../config/env.js";
import logger from "../../config/logger.js";
import ApiError from "../../utils/ApiError.js";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASS },
});

export async function sendVerificationCode(email, code) {
  const mailOptions = {
    from: env.EMAIL_USER,
    to: email,
    subject: "NurseConnect: Email Verification Code",
    text: [
      "Dear User,",
      "",
      `Your one-time verification code is: ${code}`,
      "",
      `This code expires in ${env.OTP_TTL_MINUTES} minutes. Please do not share it with anyone.`,
    ].join("\n"),
  };

  try {
    await transporter.sendMail(mailOptions);
    logger.info(`Verification email sent to ${email}`);
  } catch (error) {
    logger.error("Email send failed", error);
    throw ApiError.serviceUnavailable("Could not send the verification email");
  }
}
