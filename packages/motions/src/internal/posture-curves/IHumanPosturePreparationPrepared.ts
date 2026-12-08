import type { IAutoMoviePose } from "@automovie/interface";

import type { IHumanPosturePreparationSource } from "../body-kinematics/IHumanPosturePreparationSource";

/**
 * One preparation's public pose and the source it was solved from: values, as
 * the authoring is. Neither is changed once prepared.
 */
export interface IHumanPosturePreparationPrepared {
  /**
   * The canonical output of the source resolution, a value the caller does
   * not change.
   */
  pose: IAutoMoviePose;

  /**
   * The authoring and its solve.
   */
  readonly source: IHumanPosturePreparationSource;
}
