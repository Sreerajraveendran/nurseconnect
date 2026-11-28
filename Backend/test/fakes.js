/**
 * In-memory stand-ins for Stripe and the mailer. Only the calls the API makes
 * are implemented, and each returns the minimal shape the services read.
 */
let counter = 0;
const nextId = (prefix) => `${prefix}_${++counter}`;

/** Email -> last OTP "sent", so tests can complete the verification flow. */
export const sentCodes = new Map();

/** PaymentIntent id -> status, so tests can move a payment along. */
export const intentStatus = new Map();

export const fakeStripe = {
  accounts: {
    create: async () => ({ id: nextId("acct") }),
    retrieve: async (id) => ({ id, charges_enabled: true, object: "account" }),
    createLoginLink: async (id) => ({ url: `https://stripe.test/login/${id}` }),
  },
  accountLinks: {
    create: async ({ account }) => ({ url: `https://stripe.test/onboard/${account}` }),
  },
  paymentIntents: {
    create: async () => {
      const id = nextId("pi");
      intentStatus.set(id, "requires_payment_method");
      return { id, client_secret: `${id}_secret` };
    },
    retrieve: async (id) => ({
      id,
      status: intentStatus.get(id) ?? "processing",
      latest_charge: { receipt_url: `https://stripe.test/receipt/${id}` },
    }),
    list: async () => ({ data: [] }),
  },
  balance: { retrieve: async () => ({ available: [], pending: [] }) },
  charges: { list: async () => ({ data: [] }) },
  balanceTransactions: { list: async () => ({ data: [] }) },
  payouts: { list: async () => ({ data: [] }) },
  transfers: { list: async () => ({ data: [] }) },
};
