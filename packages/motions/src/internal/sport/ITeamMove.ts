import type { ITeamArm } from "./ITeamArm";
import type { ITeamSeconds } from "./ITeamSeconds";

/** One team ball skill, as its technique is taught. */
export interface ITeamMove {
  /** The hand that plays the ball. Both hands do the same when `other` is `same`. */
  readonly hand: ITeamArm;

  /** The other hand, which stays free when absent. */
  readonly other?: ITeamArm | "same";

  /** Degrees both knees bend as the stroke is set, and at the ball. */
  readonly knees: readonly [ready: number, stroke: number];

  /** Degrees the body tilts forward as the stroke is set, and at the ball. */
  readonly pitch: readonly [ready: number, stroke: number];

  /**
   * Degrees the shoulders turn toward the playing hand before the stroke, and past the
   * front after it; no turn when absent.
   */
  readonly turn?: readonly [back: number, through: number];

  /** The skill's own pace. */
  readonly seconds: ITeamSeconds;
}
