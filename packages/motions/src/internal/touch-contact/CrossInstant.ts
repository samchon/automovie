import type { CrossPhase } from "./CrossPhase";

/** The sign of the cross's instants: one per touched region. */
export type CrossInstant = "start" | CrossPhase | "end";
