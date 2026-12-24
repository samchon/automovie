import type { ITeamPlace } from "./ITeamPlace";

/** Where one hand is as the stroke is set, at the ball and at its end. */
export interface ITeamArm {
  /** Whether the elbow is held out at shoulder height or hangs by the side. */
  readonly elbow: "out" | "down";

  /** Set for the stroke. */
  readonly ready: ITeamPlace;

  /** At the ball. */
  readonly stroke: ITeamPlace;

  /** The end of the follow-through. The hand stays at the ball's place when absent. */
  readonly finish?: ITeamPlace;
}
