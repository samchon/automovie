import type { IHumanSimulationMember } from "../IHumanSimulationMember";

/**
 * The profile a window solves for a performer and its targets.
 */
export type IResult = Pick<
  IHumanSimulationMember,
  "profile" | "riders" | "targets" | "impulseFrames"
>;
