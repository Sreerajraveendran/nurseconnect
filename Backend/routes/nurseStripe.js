import express from "express";
import Stripe from "stripe";
const NursePayrouter = express.Router();
import nurseModel from "../models/NurseShema.js";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// POST /api/stripe/create-account
// body: { nurseId: string }
NursePayrouter.post("/create-account", async (req, res) => {
  try {
    const { nurseId } = req.body;

    if (!nurseId) {
      return res.status(400).json({ error: "nurseId is required" });
    }
    const nurse = await nurseModel.findById(nurseId);
    if (!nurse) {
      return res.status(404).json({ error: "Nurse not found" });
    }
    // 1. Create a new Stripe Connected Account (Standard or Express)
    const account = await stripe.accounts.create({
      type: "express", // or "standard" based on your flow
      country: "US", // or your country
      email: nurse.email, // optionally pass nurse's email if you have it
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });
    await nurseModel.findByIdAndUpdate(nurseId, {
      stripeAccountId: account.id,
    });
    console.log(`Save account.id=${account.id} for nurseId=${nurseId}`);

    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: ` http://localhost:5173/`, // redirect here if user refreshes
      return_url: ` http://localhost:5173/`, // redirect after completing onboarding
      type: "account_onboarding",
    });

    // 4. Send onboarding URL to frontend
    res.json({ onboardingUrl: accountLink.url });
  } catch (error) {
    console.error("Stripe create-account error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});
NursePayrouter.get("/account/:nurseId", async (req, res) => {
  const { nurseId } = req.params;

  try {
    const nurse = await nurseModel.findById(nurseId);

    if (!nurse || !nurse.stripeAccountId) {
      return res.status(404).json({ message: "Stripe account not found" });
    }

    // You can optionally fetch account details from Stripe if needed
    const account = await stripe.accounts.retrieve(nurse.stripeAccountId);
    const balance = await stripe.balance.retrieve({
      stripeAccount: nurse.stripeAccountId,
    });
    const transfers = await stripe.transfers.list({
      destination: nurse.stripeAccountId,
      limit: 20, // you can increase or paginate
    });
    res.json({
      ...account,
      balance,
      transfers: transfers.data,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to fetch Stripe account", error: err.message });
  }
});
NursePayrouter.get("/account/:nurseId/login-link", async (req, res) => {
  const { nurseId } = req.params;

  try {
    const nurse = await nurseModel.findById(nurseId);
    if (!nurse || !nurse.stripeAccountId) {
      return res.status(404).json({ message: "Stripe account not found" });
    }

    const loginLink = await stripe.accounts.createLoginLink(
      nurse.stripeAccountId,
    );

    res.json({ url: loginLink.url });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to create login link", error: err.message });
  }
});

// Charge platform and simulate fine on nurse

NursePayrouter.post("/create-payment-intent", async (req, res) => {
  try {
    const { amount } = req.body; // amount in paise (₹500 = 50000)

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount || 50000, // default ₹500
      currency: "inr",
      automatic_payment_methods: { enabled: true },
    });

    res.send({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (err) {
    console.error("Stripe error:", err);
    res.status(500).json({ error: err.message });
  }
});
export default NursePayrouter;
