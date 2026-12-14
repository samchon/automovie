import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read the horizontal direction to the target or use the current heading at zero displacement. */
export function readStrikingTargetLine(
  root: IAutoMovieVector3,
  target: IAutoMovieVector3,
  yaw: number,
): IAutoMovieVector3 {
  const d: IAutoMovieVector3 = {
    x: target.x - root.x,
    y: 0,
    z: target.z - root.z,
  };
  if (AutoMovieCoreVector3.length(d) > 1e-6)
    return AutoMovieCoreVector3.normalize(d);
  return AutoMovieCoreVector3.fromHeading(yaw);
}
