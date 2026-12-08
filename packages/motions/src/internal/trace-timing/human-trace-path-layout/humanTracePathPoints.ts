import type {
  IAutoMovieMotionHumanTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRACE_PATH_CIRCLE } from "./HUMAN_TRACE_PATH_CIRCLE";

/**
 * A path's via points in its frame, metres.
 * Parameter path: The path.
 * Parameter radius: A circle's radius, metres, resolved by the caller.
 * Parameter start: A circle's starting angle, radians from the frame's +X
 * toward +Z.
 * Returns: The points, consecutive points distinct.
 */
export function humanTracePathPoints(
  path: IAutoMovieMotionHumanTrace.IPath,
  radius: number,
  start: number,
): IAutoMovieVector3[] {
  if (path.type === "polyline") return path.points.map((p) => ({ ...p }));
  const out: IAutoMovieVector3[] = [];
  const turns: number = path.turns ?? 1;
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
