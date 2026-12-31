import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import type { IGapProof } from "./IGapProof";
import { boundGapRounding } from "./boundGapRounding";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";
import { upperFrameProduct } from "./upperFrameProduct";

/**
 * Whether a proven gap and its nesting are still true of the present places.
 *
 * A common invertible change of frame preserves separation and nesting. Treat the computed
 * change as a candidate map. Bound how far it actually takes both boxes from the proof,
 * including the first box's inversion error. The proven gap already excludes the errors of its
 * own places.
 */
export function holdsGap({ proof, a, b }: AutoMoviePhysicsSurfaceGap.IHeld): boolean {
  const { gap, a: one, b: other }: IGapProof = proof as IGapProof;
  const nowA: ICrossingSlot = (a as ICrossingSurface).slot;
  const nowB: ICrossingSlot = (b as ICrossingSurface).slot;
  if (!isSame(one, nowA) || !isSame(other, nowB)) return false;
  if (gap === Infinity || (one === nowA && other === nowB)) return true;
  const inverse: Float64Array | null = invertGapFrame(nowA.place, HOLD_INV);
  if (inverse === null) return false;
  const map: Float64Array | null = joinGapFrames(one.place, inverse, HOLD_MAP);
  // The old or composed frame can itself be singular. A singular map does
  // not preserve the inside of a closed surface.
  if (map === null || invertGapFrame(map, HOLD_INV) === null) return false;
  const moved: number = upperSum(displacement(one, nowA, map), displacement(other, nowB, map));
  if (moved >= gap) return false;
  const uncertainty: number = upperSum(
    upperSum(nowA.error, nowB.error),
    upperSum(boundGapRounding(nowA.extent, nowA.place), boundGapRounding(nowB.extent, nowB.place)),
  );
  // sqrt(||M||_1 ||M||_inf) <= max(||M||_1, ||M||_inf).
  let stretch: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    stretch = Math.max(
      stretch,
      upperSum(Math.abs(map[i]!), upperSum(Math.abs(map[i + 3]!), Math.abs(map[i + 6]!))),
      upperSum(Math.abs(map[3 * i]!), upperSum(Math.abs(map[3 * i + 1]!), Math.abs(map[3 * i + 2]!))),
    );
  }
  return upperSum(moved, upperProduct(stretch, uncertainty)) < gap;
}

/** Upper norm of the affine residual on the whole local extent. */
function displacement(before: ICrossingSlot, now: ICrossingSlot, map: Float64Array): number {
  const { extent, place }: ICrossingSlot = now;
  function component(row: number): number {
    let bound: number = 0;
    for (let column: number = 0; column < 12; column += 3) {
      const offset: number = column === 9 ? map[9 + row]! : 0;
      const target: number = before.place[column + row]!;
      let high: number = upperSum(offset, -target);
      let negative: number = upperSum(target, -offset);
      for (let k: number = 0; k < 3; ++k) {
        const weight: number = map[3 * k + row]!;
        const coordinate: number = place[column + k]!;
        high = upperSum(high, upperFrameProduct(weight, coordinate));
        negative = upperSum(negative, upperFrameProduct(-weight, coordinate));
      }
      const axis: number = column / 3;
      const reach: number = column === 9 ? 1 :
        Math.max(Math.abs(extent[axis]!), Math.abs(extent[axis + 3]!));
      bound = upperSum(bound, upperProduct(Math.max(high, negative), reach));
    }
    return bound;
  }
  return upperHypot3(component(0), component(1), component(2));
}

// Neither frame escapes. The map calculation has no callbacks or vertex reads.
const HOLD_INV: Float64Array = new Float64Array(12);
const HOLD_MAP: Float64Array = new Float64Array(12);

function isSame(one: ICrossingSlot, other: ICrossingSlot): boolean {
  return one.shape === other.shape && one.local === other.local && one.error === other.error;
}
