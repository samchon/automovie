import type { IAutoMovieVector3 } from "@automovie/interface";
import type { Points } from "./Points";
import type { Joints } from "./Joints";

/**
 * A single bearing station and the scapular assistance needed at each instant.
 */
export interface IWorking {
  shift: IAutoMovieVector3;
  joints(degrees: number, ratio: number, wrists: Points): Joints;
}
