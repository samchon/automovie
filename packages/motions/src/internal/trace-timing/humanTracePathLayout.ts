import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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
    !(Number.isInteger(path.turns) && path.turns >= 1)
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

/*
 * The private solver behind `AutoMovieMotionHumanTrace`: a path's via points
 * in its frame, and the path timed through them.
 *
 * The geometric path is the minimum-jerk path through the via points (Flash
 * and Hogan 1985, J Neurosci 5:1688; `HumanMinimumJerkSpline`), at rest at
 * both ends and at every pen transition, and its timing the time-optimal one
 * under a box on each
 * coordinate's rate and acceleration (TOPP-RA, Pham and Pham 2018, IEEE T-RO
 * 34:645; `parametrizeHumanKnots`). A window longer than the time-optimal timing is
 * filled by scaling the time uniformly, which keeps the path's shape and
 * slows every rate in proportion (Hollerbach 1984, ASME J Dyn Syst Meas
 * Control 106:102), so the path stays within its limits.
 */
/**
 * How many via points a circle is drawn through, its start repeated at its
 * end: 24 points place each within 1.2 % of the radius of the arc between
 * its neighbours (sagitta `r (1 - cos(pi / 24))`), below a millimetre for
 * any hand-sized circle.
 */
const HUMAN_TRACE_PATH_CIRCLE: number = 24;

/**
 * A path's via points in its frame, metres.
 * Parameter path: The path.
 * Parameter radius: A circle's radius, metres, resolved by the caller.
 * Parameter start: A circle's starting angle, radians from the frame's +X
 * toward +Z.
 * Returns: The points, consecutive points distinct.
 */
function humanTracePathPoints(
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

/**
 * The index of the first point that repeats the one before it, or -1.
 * Parameter points: The via points.
 * Returns: The index.
 */
function humanTracePathRepeated(points: readonly IAutoMovieVector3[]): number {
  for (let k: number = 1; k < points.length; ++k) {
    const a: IAutoMovieVector3 = points[k - 1]!;
    const b: IAutoMovieVector3 = points[k]!;
    if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) === 0) return k;
  }
  return -1;
}

/**
 * A site's affordance aperture, metres.
 */
function aperture(
  context: IAutoMovieMotionHumanActionContext,
  site: IAutoMovieMotionFrameTargetSite,
): number {
  const found: IAutoMovieAffordance | undefined =
    site.entity === undefined
      ? undefined
      : context
          .prop(site.entity)
          .prop.affordances?.find(
            (a: IAutoMovieAffordance): boolean => a.id === site.site,
          );
  if (found?.aperture === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "path.radius.site",
      value: `${site.entity ?? context.subject}.${site.site}`,
      reason: "the circle's radius is read from the site's aperture, and the site states none",
      fix: "give the circle's radius in metres",
    });
  return found.aperture;
}

/**
 * The angle in the frame's XZ plane, radians from +X toward +Z, of the
 * performer's root as the action is entered: where a `near` circle starts.
 */
function nearest(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): number {
  const frame: IAutoMovieRigidTransform =
    target.type === "world"
      ? target.transform
      : AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(context.entry.posture.root, frame.position),
  );
  return Math.atan2(local.z, local.x);
}
