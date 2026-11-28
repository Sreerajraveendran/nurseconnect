import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { AppContextProvider } from "./context/Appcontext.jsx";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { STRIPE_PUBLISHABLE_KEY } from "./config/env.js";
import { installSessionGuard } from "./store/session.js";

// A rejected token signs the user out everywhere, not just in the API client.
installSessionGuard();

// The publishable key is safe in the bundle, but it still belongs in config so
// test and live deployments do not need a code change to switch accounts.
const stripePromise = STRIPE_PUBLISHABLE_KEY
  ? loadStripe(STRIPE_PUBLISHABLE_KEY)
  : null;

if (!STRIPE_PUBLISHABLE_KEY) {
  console.warn(
    "VITE_STRIPE_PUBLISHABLE_KEY is not set - payment forms will not render. " +
      "Copy Frontend/.env.example to Frontend/.env.",
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AppContextProvider>
        <Elements stripe={stripePromise}>
          <App />
        </Elements>
      </AppContextProvider>
    </BrowserRouter>
  </StrictMode>,
);
