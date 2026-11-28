import { asyncHandler, ROLES } from "@nurseconnect/common";
import * as paymentsService from "./payments.service.js";

export const createIntent = asyncHandler(async (req, res) => {
  const result = await paymentsService.createIntent({
    payerId: req.principal.id,
    ...req.body,
  });
  res.status(200).json(result);
});

/** Only the payer, the paid nurse or an admin may refresh a payment's status. */
export const syncStatus = asyncHandler(async (req, res) => {
  const payment = await paymentsService.syncStatus(req.params.paymentId, req.principal);
  res.status(200).json(payment);
});

/** Non-staff callers only ever see their own payment rows. */
export const history = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;

  const scope =
    role === ROLES.ADMIN
      ? {}
      : role === ROLES.NURSE
        ? { nurseId: id }
        : { userId: id };

  const payments = await paymentsService.history(scope);
  res.status(200).json({ success: true, data: payments });
});

export const platformSummary = asyncHandler(async (_req, res) => {
  const summary = await paymentsService.platformSummary();
  res.status(200).json({ success: true, ...summary });
});
