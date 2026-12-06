import { CAPTURE_PLAN_KEYS } from "./CAPTURE_PLAN_KEYS";

/**
 * Every key the reader admits, for constant-time lookup.
 */
export const CAPTURE_PLAN_KNOWN_KEYS: ReadonlySet<string> = new Set(
  CAPTURE_PLAN_KEYS,
);
