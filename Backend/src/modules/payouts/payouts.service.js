import stripe from "../../config/stripe.js";
import env from "../../config/env.js";
import { logger, ApiError } from "@nurseconnect/common";
import * as nursesService from "../nurses/nurses.service.js";

/**
 * Creates (or reuses) the nurse's Stripe Express account and returns an
 * onboarding link. Reusing an existing account id matters: creating a second
 * connected account for the same nurse orphans any balance on the first.
 */
export async function createOnboardingLink(nurseId) {
  const nurse = await nursesService.findPayoutProfile(nurseId);
  if (!nurse) throw ApiError.notFound("Nurse not found");

  let accountId = nurse.stripeAccountId;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email: nurse.email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata: { nurseId: nurse.id },
    });

    accountId = account.id;
    await nursesService.attachStripeAccount(nurseId, accountId);
    logger.info(`Created Stripe account ${accountId} for nurse ${nurseId}`);
  }

  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: env.STRIPE_ONBOARDING_REFRESH_URL,
    return_url: env.STRIPE_ONBOARDING_RETURN_URL,
    type: "account_onboarding",
  });

  return { onboardingUrl: accountLink.url };
}

export async function getAccountOverview(nurseId) {
  const nurse = await nursesService.findPayoutProfile(nurseId);
  if (!nurse?.stripeAccountId) {
    throw ApiError.notFound("Stripe account not found");
  }

  const [account, balance, transfers] = await Promise.all([
    stripe.accounts.retrieve(nurse.stripeAccountId),
    stripe.balance.retrieve({ stripeAccount: nurse.stripeAccountId }),
    stripe.transfers.list({ destination: nurse.stripeAccountId, limit: 20 }),
  ]);

  return { ...account, balance, transfers: transfers.data };
}

export async function createLoginLink(nurseId) {
  const nurse = await nursesService.findPayoutProfile(nurseId);
  if (!nurse?.stripeAccountId) {
    throw ApiError.notFound("Stripe account not found");
  }

  const loginLink = await stripe.accounts.createLoginLink(nurse.stripeAccountId);
  return { url: loginLink.url };
}

/**
 * Standalone PaymentIntent used by the platform agreement fee.
 *
 * The amount is fixed server-side. The previous version accepted it from the
 * request body with a default, which let a caller set their own fee to 1 paisa.
 */
export async function createAgreementIntent() {
  const paymentIntent = await stripe.paymentIntents.create({
    amount: env.AGREEMENT_FEE_PAISE,
    currency: "inr",
    automatic_payment_methods: { enabled: true },
    description: "NurseConnect platform agreement fee",
  });

  return { clientSecret: paymentIntent.client_secret };
}
