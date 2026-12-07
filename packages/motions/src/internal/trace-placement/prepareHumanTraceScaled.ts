import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A path point scaled in the frame's XZ plane about a pivot, its height kept.
 */
export function prepareHumanTraceScaled(
  pivot: IAutoMovieVector3,
  scale: number,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: pivot.x + scale * (point.x - pivot.x),
    y: point.y,
    z: pivot.z + scale * (point.z - pivot.z),
  });
}
