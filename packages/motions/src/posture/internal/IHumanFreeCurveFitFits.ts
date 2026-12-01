import type { IAutoMoviePoseResolution, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { HumanPosturePreparation } from "./HumanPosturePreparation";
import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitCorrection } from "./HumanFreeCurveFit";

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
  ) => HumanPosturePreparation.IPrepared;

  /*
   * The native output observed independently.
   * Parameter prepared: The current preparation.
   * Parameter raw: The authored posture.
   * Parameter resolution: The borrowed forward-kinematics source, if any.
   * Returns: The anchor, or undefined when a gate fails.
   */
  observe: (
    prepared: HumanPosturePreparation.IPrepared,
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
