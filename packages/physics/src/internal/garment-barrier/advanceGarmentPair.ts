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
  const c1: number = measureGarmentPair(true, 1, pose);
  if (c1 < ends) ends = c1;
  const c3: number = measureGarmentPair(true, 3, pose);
  if (c3 < ends) ends = c3;
  const c4: number = measureGarmentPair(true, 4, pose);
  if (c4 < ends) ends = c4;
  return ends;
}

/** Largest relative travel of the two features about their mean motion. */
function boundMotion(
  edges: boolean,
  vertices: readonly number[],
  steps: ArrayLike<number>,
): number {
  const i0: number = 3 * vertices[0]!;
  const i1: number = 3 * vertices[1]!;
  const i2: number = 3 * vertices[2]!;
  const i3: number = 3 * vertices[3]!;
  const x: number =
    steps[i0]! / 4 + steps[i1]! / 4 + steps[i2]! / 4 + steps[i3]! / 4;
  const y: number =
    steps[i0 + 1]! / 4 + steps[i1 + 1]! / 4 + steps[i2 + 1]! / 4 + steps[i3 + 1]! / 4;
  const z: number =
    steps[i0 + 2]! / 4 + steps[i1 + 2]! / 4 + steps[i2 + 2]! / 4 + steps[i3 + 2]! / 4;
  const dx0: number = steps[i0]! - x;
  const dy0: number = steps[i0 + 1]! - y;
  const dz0: number = steps[i0 + 2]! - z;
  const s0: number = dx0 * dx0 + dy0 * dy0 + dz0 * dz0;
  const dx1: number = steps[i1]! - x;
  const dy1: number = steps[i1 + 1]! - y;
  const dz1: number = steps[i1 + 2]! - z;
  const s1: number = dx1 * dx1 + dy1 * dy1 + dz1 * dz1;
  const dx2: number = steps[i2]! - x;
  const dy2: number = steps[i2 + 1]! - y;
  const dz2: number = steps[i2 + 2]! - z;
  const s2: number = dx2 * dx2 + dy2 * dy2 + dz2 * dz2;
  const dx3: number = steps[i3]! - x;
  const dy3: number = steps[i3 + 1]! - y;
  const dz3: number = steps[i3 + 2]! - z;
  const s3: number = dx3 * dx3 + dy3 * dy3 + dz3 * dz3;
  const first: number = edges ? (s0 > s1 ? s0 : s1) : s0;
  let second: number = s2 > s3 ? s2 : s3;
  if (!edges && s1 > second) second = s1;
  return Math.sqrt(first) + Math.sqrt(second);
}
