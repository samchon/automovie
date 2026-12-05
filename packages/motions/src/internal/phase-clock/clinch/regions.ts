import type { IAutoMovieMotionHumanClinch, AutoMovieHumanSide } from "@automovie/interface";

import { SPREAD as CLINCH_SPREAD } from "./SPREAD";
import type { IRegionsEntry } from "./IRegionsEntry";

/**
 * The partner's region each hand grips and the sideways offset across it, a
 * share of the partner's half shoulder width toward the partner's left.
 * Parameter grip: The grip.
 * Parameter collar: The collar hand.
 * Returns: The region and offset by hand.
 */
export function regions(
  grip: IAutoMovieMotionHumanClinch.Grip,
  collar: AutoMovieHumanSide,
): IAutoMovieMotionHumanClinch.IRegionsResult {
  if (grip === "plum")
    return {
      left: { region: "nape", across: -CLINCH_SPREAD },
      right: { region: "nape", across: CLINCH_SPREAD },
    };
  const neck: IRegionsEntry = {
    region: collar === "right" ? "neckLeft" : "neckRight",
    across: 0,
  };
  const elbow: IRegionsEntry = {
    region: collar === "right" ? "elbowRight" : "elbowLeft",
    across: 0,
  };
  return collar === "right"
    ? { right: neck, left: elbow }
    : { left: neck, right: elbow };
}
