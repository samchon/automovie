import type { ILooseSide } from "./ILooseSide";

/**
 * Precompute the sorted saturation force thresholds and active compliance sums
 * of two unlayered opposing sides once per rule, avoiding per-query allocations
 * and property reads in {@link pressMatter}.
 *
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: an elastic foundation
 *   with piecewise-linear saturation up to each side's maximum compression.
 */
export function prepareSides(
  sides: readonly [ILooseSide, ILooseSide],
): ISides {
  const s0: ILooseSide = sides[0];
  const s1: ILooseSide = sides[1];
  const c0: number = s0.compliance;
  const m0: number = s0.most;
  const c1: number = s1.compliance;
  const m1: number = s1.most;
  const e0: number = c0 > 0 && m0 < Infinity ? m0 / c0 : Infinity;
  const e1: number = c1 > 0 && m1 < Infinity ? m1 / c1 : Infinity;
  let ends: Float64Array;
  if (e0 < Infinity && e1 < Infinity) {
    ends = e0 <= e1
      ? Float64Array.of(e0, e1, Infinity)
      : Float64Array.of(e1, e0, Infinity);
  } else if (e0 < Infinity) {
    ends = Float64Array.of(e0, Infinity);
  } else if (e1 < Infinity) {
    ends = Float64Array.of(e1, Infinity);
  } else {
    ends = Float64Array.of(Infinity);
  }
  const compliances: Float64Array = new Float64Array(ends.length);
  let from: number = 0;
  for (let i: number = 0; i < ends.length; ++i) {
    let sum: number = 0;
    if (c0 > 0 && m0 / c0 > from) sum += c0;
    if (c1 > 0 && m1 / c1 > from) sum += c1;
    compliances[i] = sum;
    from = ends[i]!;
  }
  return { ends, compliances, firstCompliance: c0, firstMost: m0 };
}

/** Precomputed saturation table for two unlayered sides. */
interface ISides {
  /** Sorted finite saturation forces in newtons, terminated by `Infinity`. */
  readonly ends: Float64Array;

  /** Sum of compliances still active above each segment start (`0` means fall back to `firm`). */
  readonly compliances: Float64Array;

  /** Compliance of side 0 in metres per newton. */
  readonly firstCompliance: number;

  /** Maximum compression of side 0 in metres. */
  readonly firstMost: number;
}
