import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanThrowObjectLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePath as throwObjectLaunchPreparePath } from "../../throwing/throw-object-launch/preparePath";

/**
 * The ball's centre along the launch's path, at seconds of the catch.
 */
export function prepareCentre(
  launch: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch,
  released: number,
  offset: IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  const path = throwObjectLaunchPreparePath(launch);
  return (t: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(path(Math.max(0, t - released)), offset);
}
