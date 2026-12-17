import type { WardrobeJacketOnPhase } from "./WardrobeJacketOnPhase";

/** The seating instants on the prepared clock, with the returning `relax`. */
export type WardrobeJacketOnInstant = WardrobeJacketOnPhase | "relax" | "start" | "end";
