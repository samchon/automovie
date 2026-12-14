import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../../reference-frames/UP";

/**
 * Prepare the shortest turn that takes +Y onto a unit direction: its axis is
 * the direction's own, and the half turn of a direction straight down is about
 * +X.
 */
export function prepareTurnUp(): (to: IAutoMovieVector3) => IAutoMovieQuaternion {
  const flip: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (to: IAutoMovieVector3): IAutoMovieQuaternion => {
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(UP, to);
    const sine: number = AutoMovieCoreVector3.length(axis);
    const degrees: number =
      (Math.atan2(sine, AutoMovieCoreVector3.dot(UP, to)) * 180) / Math.PI;
    return sine > 1e-9
      ? AutoMovieCoreQuaternion.prepareAxisAngle(axis)(degrees)
      : degrees > 90
        ? flip(180)
        : AutoMovieCoreQuaternion.identity();
  };
}
