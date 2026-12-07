import type { IAutoMovieVector3 } from "@automovie/interface";

import type { FixedSeatJoints } from "../FixedSeatJoints";
import type { Points } from "./Points";

/**
 * A single bearing station and the scapular assistance needed at each instant.
 */
export interface IWorking {
  shift: IAutoMovieVector3;
  joints(degrees: number, ratio: number, wrists: Points): FixedSeatJoints;
}
