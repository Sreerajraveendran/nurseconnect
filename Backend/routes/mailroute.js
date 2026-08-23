import express from "express";
import { sendVerificationCode } from "../mail/sendmail.js";
const emailroute = express.Router();

let verificationStore = {}; // In-memory, use Redis/DB in production

// 1. Send verification code
emailroute.post("/send-code", async (req, res) => {
  const { email } = req.body;
  const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit code

  verificationStore[email] = code;
  console.log(`Sent OTP for ${email}: ${code}`); // <-- add this line

  try {
    await sendVerificationCode(email, code);
    res.json({ success: true, message: "Verification code sent." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. Verify the code
emailroute.post("/verify-code", (req, res) => {
  const { email, code } = req.body;
  console.log("Verifying OTP for:", email, code);
  console.log("Stored code:", verificationStore[email]);
  if (verificationStore[email] === code) {
    delete verificationStore[email]; // clear once verified
    res.json({ success: true, message: "Email verified successfully!" });
  } else {
    res
      .status(400)
      .json({ success: false, message: "Invalid verification code." });
  }
});

export default emailroute;
