import type { IHumanPathParameterizationAcceleration } from "./IHumanPathParameterizationAcceleration";
import type { IHumanPathParameterizationPath } from "./IHumanPathParameterizationPath";
import type { IHumanPathParameterizationVelocity } from "./IHumanPathParameterizationVelocity";

/**
 * One TOPP-RA parameterisation problem (`parametrizeHumanPath`).
 */
export interface IHumanPathParameterizationProblem {
  /**
   * The path.
   */
  path: IHumanPathParameterizationPath;

  /**
   * The first-order constraints.
   */
  velocities: readonly IHumanPathParameterizationVelocity[];

  /**
   * The second-order constraints on the path's coordinates.
   */
  accelerations: readonly IHumanPathParameterizationAcceleration[];

  /**
   * The path velocity ṡ at the start (`vel_start`).
   */
  start: number;

  /**
   * The path velocity ṡ at the end (`vel_end`).
   */
  end: number;
}
