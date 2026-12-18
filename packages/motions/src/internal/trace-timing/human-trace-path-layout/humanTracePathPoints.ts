import type {
  IAutoMovieMotionHumanTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRACE_PATH_CIRCLE } from "./HUMAN_TRACE_PATH_CIRCLE";

/**
 * A path's via points in its frame, metres. A rebound comes from its `from`
 * point and passes each struck point, rising by `rise` over the middle of each
 * two in turn.
 * Parameter path: The path.
 * Parameter radius: A circle's radius, metres, resolved by the caller.
 * Parameter start: A circle's starting angle, radians from the frame's +X
 * toward +Z.
 * Parameter turns: A circle's turns, a whole number, resolved by the caller.
 * Returns: The points, consecutive points distinct.
 */
export function humanTracePathPoints(
  path: IAutoMovieMotionHumanTrace.IPath,
  radius: number,
  start: number,
  turns: number,
): IAutoMovieVector3[] {
  if (path.type === "polyline") return path.points.map((p) => ({ ...p }));
  const out: IAutoMovieVector3[] = [];
  if (path.type === "rebound") {
    const share = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: p.x * path.size,
      y: p.y * path.size,
      z: p.z * path.size,
    });
    out.push(share(path.from));
    for (const [k, point] of path.points.entries()) {
      const before: IAutoMovieVector3 | undefined = path.points[k - 1];
      if (before !== undefined)
        out.push(share({
          x: (before.x + point.x) / 2,
          y: (before.y + point.y) / 2 + path.rise,
          z: (before.z + point.z) / 2,
        }));
      out.push(share(point));
    }
    return out;
  }
  for (let k: number = 0; k <= HUMAN_TRACE_PATH_CIRCLE * turns; ++k) {
    const angle: number = start + (2 * Math.PI * k) / HUMAN_TRACE_PATH_CIRCLE;
    out.push({
      x: radius * Math.cos(angle),
      y: 0,
      z: radius * Math.sin(angle),
    });
  }
  return out;
}
