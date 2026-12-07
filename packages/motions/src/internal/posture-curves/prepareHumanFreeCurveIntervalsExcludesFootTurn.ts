import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import { humanPostureRawEligible } from "./humanPostureRawEligible";

/**
 * A validated previous foot and a current orientation goal bound an interval
 * before IK. An accepted foot lies within AutoMovieEngineRomTolerance of its goal and within
 * STEP of the previous achieved orientation. A second ROM tolerance is reserved
 * for the independently evaluated quaternion angles. Such an interval is not
 * direct and is halved without a fit.
 */
export function prepareHumanFreeCurveIntervalsExcludesFootTurn(
  raw: IAutoMovieMotionHumanPosture,
  prior: IHumanFreeCurveFitAnchor,
): boolean {
  if (raw.rotation !== undefined || !humanPostureRawEligible(raw)) return false;
  const goals: readonly IAutoMovieHumanLimbGoal[] = Object.values(raw.limbs);
  if (goals.length * 3 !== prior.rotations.length) return false;
  for (let index: number = 0; index < goals.length; ++index) {
    const goal: IAutoMovieQuaternion | undefined = goals[index]!.rotation;
    if (goal === undefined) continue;
    const previous: IAutoMovieQuaternion = prior.rotations[3 * index + 2]!;
    const angle: number =
      (AutoMovieEngineQuaternion.angleAfterNormalize(
        previous,
        AutoMovieEngineQuaternion.normalize(goal),
      ) *
        180) /
      Math.PI;
    if (
      angle >
      AutoMovieEngineHingedArmSwivel.STEP + 2 * AutoMovieEngineRomTolerance
    )
      return true;
  }
  return false;
}
