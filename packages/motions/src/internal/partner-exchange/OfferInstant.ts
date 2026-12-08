import type { OfferCue } from "./OfferCue";

/** The instants of a hand-over role's phases, with the names an offer adds. */
export type OfferInstant = "start" | "approach" | "contact" | "release" | "end" | OfferCue;
