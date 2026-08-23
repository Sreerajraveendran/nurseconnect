import axios from "axios";
import { BASE_URL } from "../config/env.js";

const TOKEN_KEY = "nc.auth.token";

/**
 * Reading/writing the token goes through these helpers rather than touching
 * localStorage inline, so there is one key and one place to change if the
 * storage strategy moves (for example to httpOnly cookies).
 */
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable (private mode) - requests simply go unauthenticated */
  }
}

export function clearToken() {
  setToken(null);
}

/** Callbacks invoked when the server rejects our token. */
const unauthorizedHandlers = new Set();

export function onUnauthorized(handler) {
  unauthorizedHandlers.add(handler);
  return () => unauthorizedHandlers.delete(handler);
}

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
});

/**
 * Attaches the bearer token to every outgoing request. Centralising this is the
 * point of the shared client: no call site has to remember to authenticate, and
 * none can forget.
 */
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    // 401 means the token is missing, expired or no longer valid. Drop it and
    // let the app return the user to a signed-out state.
    if (status === 401) {
      clearToken();
      unauthorizedHandlers.forEach((handler) => handler(error));
    }

    // Surface the API's message so callers can show something useful.
    error.message =
      error.response?.data?.message ?? error.message ?? "Request failed";

    return Promise.reject(error);
  },
);

/**
 * Normalises an axios rejection into the `{ success, message }` shape the
 * stores already return to components.
 */
export function toFailure(error, fallback = "Something went wrong") {
  return {
    success: false,
    message: error?.response?.data?.message ?? error?.message ?? fallback,
  };
}

export default api;
