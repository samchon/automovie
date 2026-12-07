import { AutoMovieEngineVector3 } from "@automovie/engine";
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
  if (AutoMovieEngineVector3.length(d) > 1e-6)
    return AutoMovieEngineVector3.normalize(d);
  return AutoMovieEngineVector3.fromHeading(yaw);
}
