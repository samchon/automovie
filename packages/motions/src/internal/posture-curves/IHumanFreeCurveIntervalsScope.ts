import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";

/**
 * What a free-leg curve's knots toward one end are solved from.
 */
export interface IHumanFreeCurveIntervalsScope {
  /**
   * The curve's authoring at a phase in [0,1].
   * Parameter ratio: The phase.
   * Returns: The authored posture.
   */
  at: (ratio: number) => IAutoMovieMotionHumanPosture;

  /**
   * The curve's correction (`IHumanFreeCurveFitFits.correct`).
   */
  correct: IHumanFreeCurveFitFits["correct"];

  /**
   * The phase of the knot the chain starts from.
   */
  start: number;

  /**
   * The phase the chain heads to, 0 or 1.
   */
  end: number;

  /**
   * The anchor at `start`.
   */
  origin: IHumanFreeCurveFitAnchor;
}
