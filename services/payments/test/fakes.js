/**
 * In-memory stand-in for Stripe. Only the calls the payments service makes
 * are implemented, and each returns the minimal shape it reads.
 */
let counter = 0;
const nextId = (prefix) => `${prefix}_${++counter}`;

/** PaymentIntent id -> status, so tests can move a payment along. */
export const intentStatus = new Map();

/** PaymentIntent ids whose charge has been refunded. */
export const refundedIntents = new Set();

/** PaymentIntent id -> metadata it was created with. */
const intentMetadata = new Map();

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
    create: async ({ metadata } = {}) => {
      const id = nextId("pi");
      intentStatus.set(id, "requires_payment_method");
      intentMetadata.set(id, metadata ?? {});
      return { id, client_secret: `${id}_secret` };
    },
    retrieve: async (id) => ({
      id,
      status: intentStatus.get(id) ?? "processing",
      metadata: intentMetadata.get(id) ?? {},
      latest_charge: { receipt_url: `https://stripe.test/receipt/${id}`, refunded: refundedIntents.has(id) },
    }),
    list: async () => ({ data: [] }),
  },
  balance: { retrieve: async () => ({ available: [], pending: [] }) },
  charges: { list: async () => ({ data: [] }) },
  balanceTransactions: { list: async () => ({ data: [] }) },
  payouts: { list: async () => ({ data: [] }) },
  transfers: { list: async () => ({ data: [] }) },
};
