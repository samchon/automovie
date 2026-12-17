import type { WardrobeHeadwearPhase } from "./WardrobeHeadwearPhase";

/** The placing hand's instants on the prepared clock, with the announced `ready`. */
export type WardrobeHeadwearInstant = WardrobeHeadwearPhase | "ready" | "start" | "end";
