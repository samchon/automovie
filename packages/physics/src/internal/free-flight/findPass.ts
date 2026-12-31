import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVectorsOperations,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { boundCurveMotion } from "../influence/boundCurveMotion";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { IFlightPass } from "./IFlightPass";

const { dot } = AutoMovieGeometryVectorsOperations;

/**
 * Find where a moving place is nearest to a wanted one.
 *
 * The interval `[from, to]` is split at any interior knots of `wanted` and at
 * least `INITIAL_PARTS` uniform spans, then adaptively bisected wherever the
 * cubic-Hermite midpoint deviation from the straight chord exceeds `near`
 * (Burden & Faires, *Numerical Analysis*, 9th ed., ch. 3.4). On each leaf span,
 * the secant minimum is refined by `STEPS` velocity-projection steps.
 *
 * @param read Write place and speed of what moves, six numbers.
 * @param near Metres that count as met.
 * @param acceleration Greatest root acceleration on the interval when known.
 * @returns The first pass that counts as met after it was away, and the nearest one of all.
 */
export function findPass(
  read: (second: number, out: Float64Array) => void,
  wanted: IAutoMovieStagedCurve,
  from: number,
  to: number,
  near: number,
  acceleration?: number,
): { readonly first: IFlightPass | null; readonly nearest: IFlightPass } {
  const own: Float64Array = new Float64Array(6);
  const [place, pace]: [Float64Array, Float64Array] = [
    new Float64Array(3),
    new Float64Array(3),
  ];
  const measure = (second: number): IPassing => {
    read(second, own);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(wanted, second, "left", place, pace);
    const offset: IFlightPass["offset"] = [
      own[0] - place[0],
      own[1] - place[1],
      own[2] - place[2],
    ];
    return {
      second,
      offset,
      distance: Math.sqrt(dot(offset, offset)),
      speed: [own[3] - pace[0], own[4] - pace[1], own[5] - pace[2]],
    };
  };
  let before: IPassing = measure(from);
  let nearest: IPassing = before;
  let first: IPassing | null = null;
  let [away, open]: [boolean, boolean] = [before.distance > near, true];
  if (to <= from) return { first, nearest };

  const marks: number[] = [];
  for (let i: number = 1; i <= INITIAL_PARTS; ++i)
    marks.push(i === INITIAL_PARTS ? to : from + ((to - from) * i) / INITIAL_PARTS);
  for (const knot of listFrameSeconds(wanted, from, to)) {
    if (knot <= from || knot >= to) continue;
    marks.push(knot);
    const right = AutoMovieGeometryMath.adjacentFloat64(knot, true);
    if (right < to) marks.push(right);
  }
  marks.sort((a, b) => a - b);

  const inspectLeaf = (left: IPassing, right: IPassing): void => {
    const way: readonly number[] = right.offset.map(
      (one, axis) => one - left.offset[axis],
    );
    const square: number = dot(way, way);
    const clamp = (second: number): number => Math.min(
      right.second,
      Math.max(left.second, second),
    );
    let best: IPassing = left.distance <= right.distance ? left : right;
    let second: number = square === 0
      ? best.second
      : left.second - ((right.second - left.second) * dot(left.offset, way)) / square;
    // No point between adjacent seconds belongs to the curve. In
    // particular the segment between the two sides of a jump does not.
    const rounds = AutoMovieGeometryMath.adjacentFloat64(left.second, true) < right.second ? STEPS : -1;
    for (let round: number = 0; round <= rounds; ++round) {
      const at = clamp(second);
      const now: IPassing = at === left.second ? left : at === right.second ? right : measure(at);
      if (now.distance < best.distance) best = now;
      const paceSq: number = dot(now.speed, now.speed);
      if (paceSq === 0) break;
      second = now.second - dot(now.offset, now.speed) / paceSq;
      if (clamp(second) === at) break;
    }
    if (best.distance < nearest.distance) nearest = best;
    if (
      open &&
      away &&
      best.distance <= near &&
      (!first ||
      best.distance < first.distance)
    )
      first = best;
    else if (first) open = false;
    away ||= right.distance > near;
  };

  const inspectSpan = (
    initialLeft: IPassing,
    initialRight: IPassing,
  ): void => {
    // Equal endpoint speeds do not exclude a whole turn between
    // readings. Bound departure from the chord on this target piece.
    const bend = acceleration === undefined ? 0 :
      (acceleration + boundCurveMotion(wanted, initialLeft.second, initialRight.second).acceleration) / 8;
    const stack: { readonly left: IPassing; readonly right: IPassing; readonly depth: number }[] = [
      { left: initialLeft, right: initialRight, depth: 0 },
    ];
    while (stack.length > 0) {
      const { left, right, depth } = stack.pop()!;
      const dt: number = right.second - left.second;
      if (depth < MAX_DEPTH && dt > 0 && near > 0) {
        // Cubic Hermite midpoint deviation from the straight chord plus velocity-turn sagitta.
        let bendSq: number = 0;
        for (let axis: number = 0; axis < 3; ++axis) {
          const chord: number = right.offset[axis]! - left.offset[axis]!;
          const avgRate: number = 0.5 * (left.speed[axis]! + right.speed[axis]!) * dt;
          const turn: number = 0.125 * (right.speed[axis]! - left.speed[axis]!) * dt;
          const err: number = Math.abs(chord - avgRate) + Math.abs(turn);
          bendSq += err * err;
        }
        const sag = Math.max(Math.sqrt(bendSq), bend * dt * dt);
        if (sag > near) {
          // Deviation scales with `dt^2`; split directly into the predicted piece count while keeping total depth <= MAX_DEPTH.
          const remaining: number = MAX_DEPTH - depth;
          const maxParts: number = remaining >= 4 ? MAX_DIRECT_SPLIT : 1 << remaining;
          const ratio: number = sag / near;
          const parts: number = Math.min(
            maxParts,
            Math.max(2, Math.ceil(Math.sqrt(ratio))),
          );
          if (parts === 2) {
            const midSecond: number = 0.5 * (left.second + right.second);
            if (midSecond > left.second && midSecond < right.second) {
              const mid: IPassing = measure(midSecond);
              stack.push(
                { left: mid, right, depth: depth + 1 },
                { left, right: mid, depth: depth + 1 },
              );
              continue;
            }
          } else {
            const depthStep: number = parts <= 4 ? 2 : parts <= 8 ? 3 : 4;
            const nextDepth: number = depth + depthStep;
            const subPoints: IPassing[] = [left];
            for (let i: number = 1; i < parts; ++i) {
              const t: number = left.second + (dt * i) / parts;
              if (t > subPoints[subPoints.length - 1]!.second && t < right.second)
                subPoints.push(measure(t));
            }
            subPoints.push(right);
            if (subPoints.length > 2) {
              for (let i: number = subPoints.length - 2; i >= 0; --i)
                stack.push({ left: subPoints[i]!, right: subPoints[i + 1]!, depth: nextDepth });
              continue;
            }
          }
        }
      }
      inspectLeaf(left, right);
    }
  };

  for (const mark of marks) {
    if (mark <= before.second) continue;
    const next: IPassing = measure(mark);
    inspectSpan(before, next);
    before = next;
  }
  return { first, nearest };
}

/** Newton refinement steps from the secant minimum of a span to the nearest second. */
const STEPS: number = 2;

/**
 * Dimensionless initial partition count (`4`) over `[from, to]`, independent of
 * frame rate; curved spans subdivide directly from their chord-deviation bound.
 */
const INITIAL_PARTS: number = 4;

/** Maximum pieces produced in a single direct split before re-checking curvature. */
const MAX_DIRECT_SPLIT: number = 16;

/**
 * Dimensionless maximum binary refinement depth (`12`, up to `2^12 = 4096`
 * sub-intervals per initial span) when subdividing spans whose cubic-Hermite
 * chord deviation exceeds `near`.
 */
const MAX_DEPTH: number = 12;

/** A pass with the speed of one place against the other. */
interface IPassing extends IFlightPass {
  readonly speed: readonly number[];
}
