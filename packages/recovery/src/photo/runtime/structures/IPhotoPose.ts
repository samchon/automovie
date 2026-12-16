import type { IPhotoPoseSite } from "./IPhotoPoseSite";

/** BlazePose's detector sites for one person. */
export interface IPhotoPose {
  /**
   * The landmark model's pose presence score.
   *
   * @minimum 0
   * @maximum 1
   */
  score: number;

  /**
   * Every detector site in BlazePose's order.
   *
   * @minItems 33
   * @maxItems 33
   */
  sites: IPhotoPoseSite[];
}
