import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanClearance } from "@automovie/interface";

import type { IHumanClearancePath } from "./IHumanClearancePath";

/*
 * The path of a swinging foot over a profile it must clear: the shortest path
 * from where it leaves to where it lands that stays on or above a required
 * height everywhere between, with its corners rounded.
 *
 * A foot stepping onto a stair, over a threshold or across an obstacle moves in
 * the vertical plane of its step. What it must clear is a height required of
 * its ankle at each place along the step (the surface under each point of its
 * sole there, plus the clearance near an edge). The shortest path above such a
 * profile is the taut string over it: the upper convex hull of the profile
 * between the two ends, which rises steeply beside a riser, runs along the line
 * of the nosings and drops once the sole is past the last edge, as the foot's
 * path on stairs does. The hull's corners are rounded within `RADIUS` so the
 * foot's direction turns smoothly, which lowers the path by at most half the
 * radius at a corner; the caller's clearance carries that.
 */

/**
 * The clearing path between two points.
 * Parameter from: Where the path starts.
 * Parameter to: Where it ends; farther along the step than `from`.
 * Parameter required: The least height at a distance along the step, metres; read
 * strictly between the two ends.
 * Returns: The path's point at a ratio of its arc length in [0, 1], with the
 * ratio at which it first stands a height above its start
 * (`IPath.lifted`).
 */
export function prepareHumanClearancePath(
  from: IAutoMovieMotionHumanClearance.IPoint,
  to: IAutoMovieMotionHumanClearance.IPoint,
  required: (z: number) => number,
): IHumanClearancePath {
  const span: number = to.z - from.z;
  if (span <= 1e-6) {
    const rise: number = to.y - from.y;
    return Object.assign(
      (ratio: number): IAutoMovieMotionHumanClearance.IPoint => ({
        z: from.z + span * ratio,
        y: from.y + rise * ratio,
      }),
      {
        lifted: (height: number): number =>
          rise >= height ? Math.min(1, height / rise) : 1,
      },
    );
  }

  // The upper hull of the ends and the profile between them.
  const count: number = Math.ceil(span / HUMAN_CLEARANCE_SPACING);
  const hull: IAutoMovieMotionHumanClearance.IPoint[] = [];
  for (let i: number = 0; i <= count; i++) {
    const z: number = from.z + (span * i) / count;
    const p: IAutoMovieMotionHumanClearance.IPoint =
      i === 0 ? from : i === count ? to : { z, y: required(z) };
    while (hull.length >= 2) {
      const a: IAutoMovieMotionHumanClearance.IPoint = hull[hull.length - 2]!;
      const b: IAutoMovieMotionHumanClearance.IPoint = hull[hull.length - 1]!;
      if ((b.z - a.z) * (p.y - a.y) - (b.y - a.y) * (p.z - a.z) < 0) break;
      hull.pop();
    }
    hull.push(p);
  }

  // Each corner cut back along its two sides and bridged by an arc.
  const line: IAutoMovieMotionHumanClearance.IPoint[] = [hull[0]!];
  for (let i: number = 1; i + 1 < hull.length; i++) {
    const v: IAutoMovieMotionHumanClearance.IPoint = hull[i]!;
    const back: IAutoMovieMotionHumanClearance.IPoint = hull[i - 1]!;
    const ahead: IAutoMovieMotionHumanClearance.IPoint = hull[i + 1]!;
    const before: number = Math.hypot(v.z - back.z, v.y - back.y);
    const after: number = Math.hypot(ahead.z - v.z, ahead.y - v.y);
    const r: number = Math.min(HUMAN_CLEARANCE_RADIUS, before / 2, after / 2);
    const p0: IAutoMovieMotionHumanClearance.IPoint = prepareToward(
      v,
      back,
    )(r / before);
    const p2: IAutoMovieMotionHumanClearance.IPoint = prepareToward(
      v,
      ahead,
    )(r / after);
    for (let k: number = 0; k <= ARC; k++) {
      const u: number = k / ARC;
      line.push({
        z: (1 - u) * (1 - u) * p0.z + 2 * u * (1 - u) * v.z + u * u * p2.z,
        y: (1 - u) * (1 - u) * p0.y + 2 * u * (1 - u) * v.y + u * u * p2.y,
      });
    }
  }
  line.push(hull[hull.length - 1]!);

  let total: number = 0;
  const pieces: IPiece[] = [];
  for (let i: number = 1; i < line.length; i++) {
    const a: IAutoMovieMotionHumanClearance.IPoint = line[i - 1]!;
    const b: IAutoMovieMotionHumanClearance.IPoint = line[i]!;
    const start: number = total;
    total = start + Math.hypot(b.z - a.z, b.y - a.y);
    pieces.push({
      start,
      length: total - start,
      before: a.y - from.y,
      rise: b.y - from.y,
      point: prepareToward(a, b),
    });
  }
  const whole: number = total;
  const after: (s: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      pieces.length,
      (k: number): number => pieces[k]!.start,
    );
  return Object.assign(
    (ratio: number): IAutoMovieMotionHumanClearance.IPoint => {
      const s: number = Math.max(0, Math.min(1, ratio)) * whole;
      const piece: IPiece = pieces[Math.max(0, after(s) - 1)]!;
      return piece.point(
        piece.length > 0 ? (s - piece.start) / piece.length : 0,
      );
    },
    {
      // The first ratio of arc length at which the path stands `height`
      // above its start: one walk along the rounded polyline to the first
      // piece that reaches it, interpolated within that piece.
      lifted: (height: number): number => {
        for (const { start, length, before, rise } of pieces) {
          if (rise < height) continue;
          const u: number =
            rise > before ? (height - before) / (rise - before) : 0;
          return whole > 0 ? (start + u * length) / whole : 1;
        }
        return 1;
      },
    },
  );
}

/**
 * The most a corner of the path is cut back along each of its sides, metres
 * (provisional).
 */
const HUMAN_CLEARANCE_RADIUS: number = 0.04;

/**
 * The spacing at which the required height is sampled along the step, metres.
 */
const HUMAN_CLEARANCE_SPACING: number = 0.001;

/**
 * A piece of the rounded polyline: the arc length it starts at and runs, the
 * heights of its two ends above the path's start, and its point.
 */
interface IPiece {
  start: number;
  length: number;
  before: number;
  rise: number;
  point: (u: number) => IAutoMovieMotionHumanClearance.IPoint;
}

/**
 * Segments of a corner's arc.
 */
const ARC: number = 8;

/**
 * A point a ratio of the way from one point to another.
 */
function prepareToward(
  a: IAutoMovieMotionHumanClearance.IPoint,
  b: IAutoMovieMotionHumanClearance.IPoint,
): (u: number) => IAutoMovieMotionHumanClearance.IPoint {
  const z: number = b.z - a.z;
  const y: number = b.y - a.y;
  return (u: number): IAutoMovieMotionHumanClearance.IPoint => ({
    z: a.z + z * u,
    y: a.y + y * u,
  });
}
