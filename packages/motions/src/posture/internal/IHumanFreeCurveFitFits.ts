import type { IAutoMoviePoseResolution, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitCorrection } from "./IHumanFreeCurveFitCorrection";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";

/*
 * The fits.
 */
export interface IHumanFreeCurveFitFits {
  /*
   * The ordinary current admission and solve.
   * Parameter share: The phase.
   * Parameter resolution: The borrowed forward-kinematics source, if any.
   * Parameter raw: The authored posture at the phase; read when absent.
   * Returns: The current preparation.
   */
  cold: (
    share: number,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
    raw?: IAutoMovieMotionHumanPosture,
  ) => IHumanPosturePreparationPrepared;

  /*
   * The native output observed independently.
   * Parameter prepared: The current preparation.
   * Parameter raw: The authored posture.
   * Parameter resolution: The borrowed forward-kinematics source, if any.
   * Returns: The anchor, or undefined when a gate fails.
   */
  observe: (
    prepared: IHumanPosturePreparationPrepared,
    raw: IAutoMovieMotionHumanPosture,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
  ) => IHumanFreeCurveFitAnchor | undefined;

  /*
   * The actual target fitted from a prior anchor under the original gates.
   * Parameter share: The phase.
   * Parameter prior: The prior anchor.
   * Parameter resolution: The borrowed forward-kinematics source, if any.
   * Parameter raw: The authored posture at the phase; read when absent.
   * Returns: The correction.
   */
  correct: (
    share: number,
    prior: IHumanFreeCurveFitAnchor,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
    raw?: IAutoMovieMotionHumanPosture,
  ) => IHumanFreeCurveFitCorrection;
}
