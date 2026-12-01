import type { IAutoMovieMotionHumanPosture, IAutoMoviePoseResolution } from "@automovie/interface";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";
import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";

/*
 * What a free-leg curve's knots toward one end are solved from.
 */
export interface IHumanFreeCurveIntervalsScope {
  /*
   * The curve's authoring at a phase in [0,1].
   * Parameter share: The phase.
   * Returns: The authored posture.
   */
  at: (share: number) => IAutoMovieMotionHumanPosture;

  /*
   * The curve's correction (`IHumanFreeCurveFitFits.correct`).
   */
  correct: IHumanFreeCurveFitFits["correct"];

  /*
   * The phase of the knot the chain starts from.
   */
  from: number;

  /*
   * The phase the chain heads to, 0 or 1.
   */
  to: number;

  /*
   * The anchor at `from`.
   */
  origin: IHumanFreeCurveFitAnchor;

  /*
   * The native forward-kinematics source the knots are solved with.
   */
  resolution: IAutoMoviePoseResolution.ISource | undefined;
}
