import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { AppContextProvider } from "./context/Appcontext.jsx";
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe("pk_test_51RQW5IGgq0PsWpsp5yyUYkFIzsYIlxaRTk2bZaHJyw6aYxGsyWDg6hEgRdqIez7uwLZIOuq0jMQJ0mtJ9wmRSFTD00q7AnRQ6V");

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AppContextProvider>
        <Elements stripe={stripePromise}>
          <App />
        </Elements>
      </AppContextProvider>
    </BrowserRouter>
  </StrictMode>
);
