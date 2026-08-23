import express from "express";
import Stripe from "stripe";
import paymentModel from "../models/PaymentSchema.js";
import nurseModel from "../models/NurseShema.js";

const Paymentrouter = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

Paymentrouter.post("/create", async (req, res) => {
  const { user, job, nurse, amount, currency = "inr" } = req.body;

  if (!user || !amount || !nurse) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const nurseData = await nurseModel.findById(nurse);

    if (!nurseData || !nurseData.stripeAccountId) {
      return res.status(400).json({ error: "Nurse Stripe account not found" });
    }

    const stripeAccount = await stripe.accounts.retrieve(
      nurseData.stripeAccountId,
    );
    if (!stripeAccount.charges_enabled) {
      return res.status(400).json({
        error: "Nurse Stripe account is not ready to receive payments",
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // amount in paisa
      currency,
      automatic_payment_methods: { enabled: true },
      transfer_data: {
        destination: nurseData.stripeAccountId,
      },
      description: `Payment to Nurse ${nurseData.name} for Job ${job}`,
    });

    const newPayment = new paymentModel({
      user,
      job,
      nurse,
      amount,
      currency,
      paymentIntentId: paymentIntent.id,
      status: "processing",
    });

    await newPayment.save();

    res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentId: newPayment._id,
    });
  } catch (error) {
    console.error("Stripe error:", error);
    res.status(500).json({ error: error.message });
  }
});

Paymentrouter.put("/update-status/:paymentId", async (req, res) => {
  const { status } = req.body;

  try {
    const updated = await paymentModel.findByIdAndUpdate(
      req.params.paymentId,
      { status },
      { new: true },
    );

    if (!updated) return res.status(404).json({ error: "Payment not found" });

    res.json(updated);
  } catch (err) {
    console.error("Update status error:", err);
    res.status(500).json({ error: "Failed to update payment status" });
  }
});
Paymentrouter.get("/paymentHistory", async (req, res) => {
  try {
    const paymentHistory = await paymentModel
      .find({})
      .populate("nurse")
      .populate("job")
      .populate("user");

    res.status(200).json({ success: true, data: paymentHistory });
  } catch (error) {
    res.status(400).json({ status: false, message: "error" });
  }
});
Paymentrouter.get("/details", async (req, res) => {
  try {
    const [balance, charges, balanceTransactions, payouts, paymentIntents] =
      await Promise.all([
        stripe.balance.retrieve(),
        stripe.charges.list({ limit: 100 }),
        stripe.balanceTransactions.list({ limit: 100 }),
        stripe.payouts.list({ limit: 100 }),
        stripe.paymentIntents.list({ limit: 100 }),
      ]);

    res.json({
      success: true,
      balance,
      charges,
      balanceTransactions,
      payouts,
      paymentIntents,
    });
  } catch (error) {
    console.error("Stripe fetch error:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default Paymentrouter;
