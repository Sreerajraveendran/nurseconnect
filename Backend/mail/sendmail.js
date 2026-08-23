import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendVerificationCode = async (email, code) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Nurse Connect: Email Verification Code",
    text: `Dear User,

Your recent request requires verification. To proceed, please enter the following secure one-time passcode into the designated field: ${code}.

For your protection, this code is time-sensitive and will expire after [duration, e.g., 10 minutes]. Please do not share this code with anyone.`,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log("Verification email sent to", email);
  } catch (err) {
    console.error("Email send error:", err);
    throw new Error("Failed to send email");
  }
};
