import type { HumanPostureAt } from "./HumanPostureAt";

/** Bind a posture reader now, take it from each read, or use the carrier. */
export type HumanFrameBefore = HumanPostureAt | "live";
