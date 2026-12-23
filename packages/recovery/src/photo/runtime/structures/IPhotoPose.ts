import type { IPhotoPoseSite } from "./IPhotoPoseSite";

/** A pose detector's sites for one person. */
export interface IPhotoPose {
  /**
   * The model's score that the pose is present.
   *
   * @minimum 0
   * @maximum 1
   */
  score: number;

  /** Every site the detector reports, in its order. */
  sites: IPhotoPoseSite[];
}
