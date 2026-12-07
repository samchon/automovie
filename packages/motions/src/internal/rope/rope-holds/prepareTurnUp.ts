import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const flip: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (to: IAutoMovieVector3): IAutoMovieQuaternion => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(UP, to);
    const sine: number = AutoMovieEngineVector3.length(axis);
    const degrees: number =
      (Math.atan2(sine, AutoMovieEngineVector3.dot(UP, to)) * 180) / Math.PI;
    return sine > 1e-9
      ? AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees)
      : degrees > 90
        ? flip(180)
        : AutoMovieEngineQuaternion.identity();
  };
}
