import type { IHumanPhaseAlias } from "./IHumanPhaseAlias";

/**
 * The reach instants named as events beside the phrase's own.
 */
export const HUMAN_REACH_PHASE_ALIASES: readonly IHumanPhaseAlias[] = [
  { name: "approach", instant: "strokeStart" },
  { name: "contact", instant: "stroke" },
  { name: "release", instant: "strokeEnd" },
];
