import { asyncHandler } from "@nurseconnect/common";
import * as payoutsService from "./payouts.service.js";

export const createOnboardingLink = asyncHandler(async (req, res) => {
  // Always the caller's own account - a nurse cannot onboard someone else.
  const result = await payoutsService.createOnboardingLink(req.principal.id);
  res.status(200).json(result);
});

export const getAccountOverview = asyncHandler(async (req, res) => {
  const overview = await payoutsService.getAccountOverview(req.params.nurseId);
  res.status(200).json(overview);
});

export const createLoginLink = asyncHandler(async (req, res) => {
  const link = await payoutsService.createLoginLink(req.params.nurseId);
  res.status(200).json(link);
});

export const confirmAgreement = asyncHandler(async (req, res) => {
  const result = await payoutsService.confirmAgreementPayment(req.principal.id, req.body.paymentIntentId);
  res.status(200).json(result);
});

export const createAgreementIntent = asyncHandler(async (req, res) => {
  const result = await payoutsService.createAgreementIntent(req.principal.id);
  res.status(200).json(result);
});
