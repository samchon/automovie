import type { FixedSeatJoints } from "../FixedSeatJoints";

/**
 * A stationary upper body and the distance used to rank it for actual
 * admission.
 */
export interface ICandidate {
  joints: FixedSeatJoints;
  squared: number;
}
