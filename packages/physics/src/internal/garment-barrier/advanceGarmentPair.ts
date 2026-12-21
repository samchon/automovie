import { classifyGarmentPair } from "./classifyGarmentPair";
import { differentiateGarmentPair } from "./differentiateGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { readGarmentPair } from "./readGarmentPair";

/** Share of the remaining gap that one advance may close. */
const CONSERVATIVE_RESCALING: number = 0.9;

interface IAdvanceScratch {
  readonly gradient: Float64Array;
  readonly startPose: Float64Array;
  readonly pose: Float64Array;
  readonly motion: Float64Array;
  readonly diff?: Float64Array;
}

/**
 * Shorten a step so that one pair stays outside its offset.
 *
 * IPC Toolkit e1b30134 (MIT), `src/ipc/ccd/additive_ccd.cpp`,
 * `AdditiveCCD::additive_ccd`, `point_triangle_ccd` and `edge_edge_ccd` in
 * standalone mode with the default rescaling 0.9 and no iteration limit,
 * itself the additive CCD of Codim-IPC 9c6cbe3a (Apache-2.0),
 * `Math/Distance/CCD.h`, that `FEM/IPC.h` calls with `eta` 0.1. A pair that
 * starts at or inside its offset admits no motion
 * (`handle_initial_proximity`). The relative coordinates remove the mean
 * motion from the distance, so it enters only the motion bound. Return the
 * given step when the pair stays clear over all of it.
 */
export function advanceGarmentPair(
  edges: boolean,
  vertices: readonly number[],
  positions: ArrayLike<number>,
  steps: ArrayLike<number>,
  offset: number,
  limit: number,
  scratch?: IAdvanceScratch,
): number {
  const gradient: Float64Array = scratch?.gradient ?? new Float64Array(9);
  const startPose: Float64Array = scratch?.startPose ?? new Float64Array(9);
  const pose: Float64Array = scratch?.pose ?? new Float64Array(9);
  const motion: Float64Array = scratch?.motion ?? new Float64Array(9);
  const diffScratch: Float64Array = scratch?.diff ?? new Float64Array(18);
  readGarmentPair(edges, vertices, positions, pose);
  const least: number = offset * offset;
  // Outside the offset, so the end points' distance is not needed here.
  let type: number = classifyGarmentPair(edges, pose);
  let square: number = measureGarmentPair(edges, type, pose);
  if (square <= least) return 0;
  const bound: number = boundMotion(edges, vertices, steps);
  if (bound === 0) return limit;
  let distance: number = Math.sqrt(square);
  let free: number = square - least;
  const gap: number = (1 - CONSERVATIVE_RESCALING) * free / (distance + offset);
  // Even the worst possible closing motion cannot consume the initial allowance.
  if (CONSERVATIVE_RESCALING * free > limit * bound * (distance + offset)) return limit;
  readGarmentPair(edges, vertices, steps, motion);
  startPose.set(pose);
  let time: number = 0;
  for (;;) {
    // A grazing trajectory may need millions of isotropic advances. Certify
    // the longer prefix along the current separation before advancing again.
    const radial: number = CONSERVATIVE_RESCALING * free / ((distance + offset) * bound);
    const remaining: number = limit - time;
    const prefix: number = projectedAdvance(edges, type, remaining, offset + gap, pose, motion, gradient, diffScratch);
    if (remaining > 0 && prefix >= remaining) return limit;
    const advance: number = Math.max(radial, prefix);
    if (time + advance <= time) return time;
    // An individual normal displacement can round away during a long
    // grazing slide. Evaluate the original linear trajectory at total time.
    for (let i: number = 0; i < 9; ++i) pose[i] = startPose[i]! + (time + advance) * motion[i]!;
    type = classifyGarmentPair(edges, pose);
    square = separate(edges, type, least, pose);
    distance = Math.sqrt(square);
    free = square - least;
    if (time > 0 && free / (distance + offset) < gap) return time;
    time += advance;
    if (time >= limit) return limit;
  }
}

/**
 * The gradient in v points along the closest separation. Every difference
 * between vertices projects linearly in time on this fixed axis. If all
 * endpoint projections clear the gap, so do their convex combinations over
 * the entire sweep. Otherwise interpolate the two minima. Their chord
 * bounds the minimum of linear functions from below until it meets the gap.
 */
function projectedAdvance(
  edges: boolean,
  type: number,
  limit: number,
  gap: number,
  pose: Float64Array,
  motion: Float64Array,
  gradient: Float64Array,
  diffScratch: Float64Array,
): number {
  differentiateGarmentPair(edges, type, pose, gradient, null, diffScratch);
  const x: number = gradient[6]!, y: number = gradient[7]!, z: number = gradient[8]!;
  const threshold: number = gap * Math.sqrt(x * x + y * y + z * z);
  if (threshold <= 0) return 0;
  let magnitude: number = threshold;
  for (let i: number = 0; i < 9; ++i)
    magnitude += Math.abs(gradient[6 + i % 3]!) * (Math.abs(pose[i]!) + limit * Math.abs(motion[i]!));
  // Bound rounding in the three dot products, their sum and the threshold.
  const guard: number = threshold + 32 * Number.EPSILON * magnitude;
  let start: number = 0;
  for (let end: number = 0; end < 2; ++end) {
    const t: number = end * limit;
    const u: number = x * (pose[0]! + t * motion[0]!) + y * (pose[1]! + t * motion[1]!) + z * (pose[2]! + t * motion[2]!);
    const w: number = x * (pose[3]! + t * motion[3]!) + y * (pose[4]! + t * motion[4]!) + z * (pose[5]! + t * motion[5]!);
    const v: number = x * (pose[6]! + t * motion[6]!) + y * (pose[7]! + t * motion[7]!) + z * (pose[8]! + t * motion[8]!);
    const least: number = edges ? v + Math.min(0, u) - Math.max(0, w) : v - Math.max(0, u, w);
    if (end === 0) {
      if (least <= guard) return 0;
      start = least;
    } else if (least <= guard) {
      return limit * ((start - guard) / (start - least));
    }
  }
  return limit;
}

/**
 * The squared distance of the pair. Far, nearly parallel edges can round to
 * an admitted distance, as the source observes; it then takes the closest
 * end points instead.
 */
function separate(
  edges: boolean,
  type: number,
  least: number,
  pose: Float64Array,
): number {
  const square: number = measureGarmentPair(edges, type, pose);
  if (!edges || square - least > 0) return square;
  let ends: number = measureGarmentPair(true, 0, pose);
  for (const candidate of [1, 3, 4])
    ends = Math.min(ends, measureGarmentPair(true, candidate, pose));
  return ends;
}

/** Largest relative travel of the two features about their mean motion. */
function boundMotion(
  edges: boolean,
  vertices: readonly number[],
  steps: ArrayLike<number>,
): number {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const i of vertices) {
    x += steps[3 * i]! / 4;
    y += steps[3 * i + 1]! / 4;
    z += steps[3 * i + 2]! / 4;
  }
  let first: number = 0;
  let second: number = 0;
  for (let k: number = 0; k < 4; ++k) {
    const i: number = 3 * vertices[k]!;
    const square: number = (steps[i]! - x) ** 2 + (steps[i + 1]! - y) ** 2 +
      (steps[i + 2]! - z) ** 2;
    if (k < (edges ? 2 : 1)) first = Math.max(first, square);
    else second = Math.max(second, square);
  }
  return Math.sqrt(first) + Math.sqrt(second);
}
