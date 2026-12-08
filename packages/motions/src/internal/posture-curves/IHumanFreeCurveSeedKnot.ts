import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveSeedLeg } from "./IHumanFreeCurveSeedLeg";

/** A free curve knot a phase's prior is read from. */
export interface IHumanFreeCurveSeedKnot {
  /** The knot's fitted anchor. */
  anchor: IHumanFreeCurveFitAnchor;

  /** Its legs, in the curve's limb order. */
  legs: IHumanFreeCurveSeedLeg[];
}
