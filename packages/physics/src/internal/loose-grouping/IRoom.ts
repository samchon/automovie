import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** Where a thing can be. */
export interface IRoom {
  /** The thing. */
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** Seconds in which it counts. */
  readonly during: IAutoMovieMotionInterval;

  /** Boxes around which it stays, or `null` when it can get anywhere. So it can in a second without a box. */
  readonly boxes: AutoMoviePhysicsLooseGrouping.IBoxes | null;

  /** Metres that it reaches beyond them. */
  readonly wide: number;
}
