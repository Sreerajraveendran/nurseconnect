import { subscribeEvents } from "@nurseconnect/common";
import { deliver } from "./hub.js";

/** The events browsers care about; every instance receives all of them. */
export const PATTERNS = ["shift.*", "jobs.application"];

export function startConsuming() {
  return subscribeEvents(PATTERNS, (event) => deliver(event));
}
