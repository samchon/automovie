import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { aperture } from "./human-trace-path-layout/aperture";
import { humanTracePathPoints } from "./human-trace-path-layout/humanTracePathPoints";
import { humanTracePathRepeated } from "./human-trace-path-layout/humanTracePathRepeated";
import { nearest } from "./human-trace-path-layout/nearest";

/**
 * A path's via points in its frame for an action, metres: a circle's radius
 * read from its site's aperture when it names one, and a `near` circle
 * started at the rim point nearest the performer as the action is entered.
 * Every reader of a path (`AutoMovieMotionHumanTrace`, a repeated trace
 * stroke) lays it out here, so they agree on it.
 * Parameter context: The occurrence's context.
 * Parameter path: The path.
 * Parameter frame: Its frame.
 * Returns: The points, consecutive points distinct.
 * Refuses with `parameter` (axis `path.points`) for a polyline of fewer
 * than two points, (axis `path.points[k]`) for a point repeating the one
 * before it, (axis `path.turns`) for a circle's turns that are not a whole
 * number from 1, and `affordance` (axis `path.radius.site`) for a circle
 * whose site states no aperture.
 */
export function humanTracePathLayout(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.IPath,
  frame: IAutoMovieMotionFrameTarget,
): IAutoMovieVector3[] {
  if (path.type === "polyline" && path.points.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path.points",
      value: path.points.length,
      reason: `a path needs at least two points, and this one has ${path.points.length}`,
      fix: "give the path its start and its end",
    });
  if (
    path.type === "circle" &&
    path.turns !== undefined &&
    (!Number.isInteger(path.turns) || path.turns < 1)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path.turns",
      value: path.turns,
      reason: `a circle is gone round a whole number of times, at least once, not ${path.turns}`,
      fix: "give the turns as a whole number from 1",
    });
  const radius: number =
    path.type === "circle"
      ? typeof path.radius === "number"
        ? path.radius
        : aperture(context, path.radius.site) / 2
      : 0;
  const start: number =
    path.type === "circle"
      ? path.start === undefined || path.start === "near"
        ? nearest(context, frame)
        : (path.start * Math.PI) / 180
      : 0;
  const laid: IAutoMovieVector3[] = humanTracePathPoints(path, radius, start);
  const k: number = humanTracePathRepeated(laid);
  if (k >= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `path.points[${k}]`,
      value: k,
      reason: `point ${k} repeats the point before it, so the path does not move between them`,
      fix: "remove the repeated point, or give the circle a positive radius",
    });
  return laid;
}
