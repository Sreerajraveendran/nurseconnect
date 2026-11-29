import { create } from "zustand";
import api, { toFailure } from "../api/client.js";

export const usePayment = create((set, get) => ({
  clientSecret: null,
  paymentId: null,
  payments: [],
  stripeData: null,
  loading: false,
  error: null,

  createPayment: async ({ job, nurse, attendance, amount, currency = "inr" }) => {
    // Guard against double-submitting a charge.
    if (get().loading || get().clientSecret) return null;

    if (!nurse || !amount) {
      set({ error: "Missing required payment data" });
      return null;
    }

    set({ loading: true, error: null });

    try {
      // `user` is no longer sent: the payer is the authenticated caller.
      const { data } = await api.post("/payment/create", {
        job,
        nurse,
        // The shift this pays for: marked paid once Stripe confirms.
        attendance,
        amount,
        currency,
      });

      set({ clientSecret: data.clientSecret, paymentId: data.paymentId, loading: false });
      return data.clientSecret;
    } catch (error) {
      set({ error: error.message, loading: false });
      return null;
    }
  },

  /**
   * Asks the API to reconcile the payment against Stripe. No status is sent -
   * the server is the authority on whether a charge succeeded.
   */
  updatePaymentStatus: async ({ paymentId }) => {
    try {
      const { data } = await api.put(`/payment/update-status/${paymentId}`);
      return { success: true, data };
    } catch (error) {
      return toFailure(error, "Failed to update payment status");
    }
  },

  getpaymentHistory: async () => {
    try {
      const { data } = await api.get("/payment/paymentHistory");
      set({ payments: Array.isArray(data.data) ? data.data : [] });
    } catch (error) {
      return toFailure(error);
    }
  },

  fetchStripeDetails: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get("/payment/details");

      set({
        stripeData: {
          balance: data.balance,
          charges: data.charges.data,
          balanceTransactions: data.balanceTransactions.data,
          payouts: data.payouts.data,
          paymentIntents: data.paymentIntents.data,
        },
        loading: false,
        error: null,
      });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },

  resetPayment: () =>
    set({ clientSecret: null, paymentId: null, loading: false, error: null, payments: [] }),
}));

export const useNursePayment = create((set) => ({
  onboardingUrl: null,
  loading: false,
  error: null,
  clientSecret: null,
  accountInfo: null,
  fineClientSecret: null,
  fineStatus: null,
  fineError: null,

  fetchStripeAccountInfo: async (nurseId) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/nursePay/account/${nurseId}`);
      set({ accountInfo: data, loading: false });
    } catch (error) {
      set({ error: "No Stripe account found", loading: false, accountInfo: null });
    }
  },

  getStripeLoginLink: async (nurseId) => {
    try {
      const { data } = await api.get(`/nursePay/account/${nurseId}/login-link`);
      return data.url;
    } catch {
      return null;
    }
  },

  createStripeAccount: async () => {
    set({ loading: true, error: null, onboardingUrl: null });
    try {
      // The account is created for the signed-in nurse; no id is sent.
      const { data } = await api.post("/nursePay/create-account");
      set({ onboardingUrl: data.onboardingUrl, loading: false });
      return data.onboardingUrl;
    } catch (error) {
      set({ error: error.message, loading: false });
      return null;
    }
  },

  /** The agreement fee is fixed server-side, so no amount is sent. */
  /**
   * After paying the agreement fee: the server asks Stripe whether it
   * succeeded and, if so, sets the agreement (the webhook does the same).
   */
  confirmAgreement: async (paymentIntentId) => {
    try {
      const { data } = await api.post("/nursePay/agreement/confirm", { paymentIntentId });
      return { success: true, ...data };
    } catch (error) {
      return toFailure(error, "Could not confirm the payment");
    }
  },

  createPaymentIntent: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post("/nursePay/create-payment-intent");
      set({ clientSecret: data.clientSecret, loading: false });
      return data.clientSecret;
    } catch (error) {
      set({ error: error.message, loading: false });
      return null;
    }
  },

  resetNursePaymentState: () =>
    set({
      onboardingUrl: null,
      loading: false,
      error: null,
      fineClientSecret: null,
      fineStatus: null,
      fineError: null,
    }),
}));
