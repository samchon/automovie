import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitCorrection } from "./IHumanFreeCurveFitCorrection";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";

/*
 * The fits.
 */
export interface IHumanFreeCurveFitFits {
  /*
   * The ordinary current admission and solve.
   * Parameter ratio: The phase.
   * Parameter raw: The authored posture at the phase; read when absent.
   * Returns: The current preparation.
   */
  cold: (
    ratio: number,
    raw?: IAutoMovieMotionHumanPosture,
  ) => IHumanPosturePreparationPrepared;

  /*
   * The native output observed independently.
   * Parameter prepared: The current preparation.
   * Parameter raw: The authored posture.
   * Returns: The anchor, or undefined when a gate fails.
   */
  observe: (
    prepared: IHumanPosturePreparationPrepared,
    raw: IAutoMovieMotionHumanPosture,
  ) => IHumanFreeCurveFitAnchor | undefined;

  /*
   * The actual target fitted from a prior anchor under the original gates.
   * Parameter ratio: The phase.
   * Parameter prior: The prior anchor.
   * Parameter raw: The authored posture at the phase; read when absent.
   * Returns: The correction.
   */
  correct: (
    ratio: number,
    prior: IHumanFreeCurveFitAnchor,
    raw?: IAutoMovieMotionHumanPosture,
  ) => IHumanFreeCurveFitCorrection;
}
