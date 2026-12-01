import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";

/*
 * How far a pinch pad may lie off its face, metres: the arm solver's
 * tolerance (`solveHumanPinchSeed`, `solveHumanPinch`).
 */
export const HUMAN_PINCH_CONTACT: number =
  HumanArmTrajectoryTerms.TOLERANCE / 1000;
