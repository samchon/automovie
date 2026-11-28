import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieAffineBoxBound,
  IAutoMovieBinary64Dyadic,
} from "@automovie/interface";

/*
 * Bound one declared affine row over a common independent-coefficient box.
 * Duplicate original IDs first combine in input order using binary64 addition.
 * The resulting floating-point coefficients, constants, bounds and target are
 * then interpreted as exact dyadic numbers. Endpoint arithmetic and the strict
 * squared-distance comparison against tolerance are exact for that row.
 *
 * Returned endpoints round outward. minimumDistanceMm is an approximate number
 * view; only infeasibleAtTolerance uses the exact comparison. A false decision
 * does not establish that several observations can be fitted simultaneously.
 * Row identities do not identify source vertices, and this box is not generated
 * geometry, continuous source support or a closest-surface distance
 * certificate. Conflicting bounds, negative IDs and exhausted raw term budgets
 * throw atomically. Exact dyadic reads require binary64 values the Engine
 * decomposition represents.
 */
export function RecoveryChartReachableBox(
  input: IAutoMovieAffineBoxBound.IInput,
): IAutoMovieAffineBoxBound.IResult {
  if (
    input.lowerMm.some(
      (x: number, k: number): boolean => x > input.upperMm[k]!,
    ) ||
    input.toleranceMm <= 0 ||
    input.maxTerms < 1 ||
    input.terms.length > input.maxTerms
  )
    throw new Error(
      "An ordered box, positive tolerance and bounded terms are required",
    );
  type Dyadic = { n: bigint; e: number };
  function exact(x: number): Dyadic {
    const value: IAutoMovieBinary64Dyadic =
      AutoMovieEngineMath.decomposeFiniteBinary64(x);
    return { n: value.significand, e: value.exponent };
  }
  function add(a: Dyadic, b: Dyadic): Dyadic {
    const e: number = Math.min(a.e, b.e);
    return { n: (a.n << BigInt(a.e - e)) + (b.n << BigInt(b.e - e)), e };
  }
  function product(a: Dyadic, b: Dyadic): Dyadic {
    return { n: a.n * b.n, e: a.e + b.e };
  }
  function difference(a: Dyadic, b: Dyadic): Dyadic {
    return add(a, { n: -b.n, e: b.e });
  }
  function outward(a: Dyadic, direction: -1 | 1): number {
    if (a.n === 0n) return 0;
    const negative: boolean = a.n < 0n,
      magnitude: bigint = negative ? -a.n : a.n;
    const leading: number = magnitude.toString(2).length - 1 + a.e,
      quantum: number = Math.max(-1074, leading - 52);
    const shift: number = a.e - quantum;
    let units: bigint =
      shift >= 0 ? magnitude << BigInt(shift) : magnitude >> BigInt(-shift);
    const remainder: boolean =
      shift < 0 && magnitude !== units << BigInt(-shift);
    if (remainder && (negative ? direction < 0 : direction > 0)) units++;
    return (negative ? -1 : 1) * Number(units) * 2 ** quantum;
  }
  const combined: Map<number, number> = new Map();
  for (const term of input.terms) {
    if (term.id < 0) throw new Error("Nonnegative control IDs are required");
    combined.set(term.id, (combined.get(term.id) ?? 0) + term.weight);
  }
  let weightSum: number = 0,
    absoluteWeightSum: number = 0;
  for (const weight of combined.values()) {
    weightSum += weight;
    absoluteWeightSum += Math.abs(weight);
  }
  const weights: Dyadic[] = [...combined.values()].map(exact);
  const lower: Dyadic[] = input.lowerMm.map(exact),
    upper: Dyadic[] = input.upperMm.map(exact);
  const lows: Dyadic[] = input.constantMm.map(exact),
    highs: Dyadic[] = input.constantMm.map(exact);
  for (const weight of weights)
    for (let k: number = 0; k < 3; k++) {
      lows[k] = add(
        lows[k]!,
        product(weight, weight.n < 0n ? upper[k]! : lower[k]!),
      );
      highs[k] = add(
        highs[k]!,
        product(weight, weight.n < 0n ? lower[k]! : upper[k]!),
      );
    }
  let squared: Dyadic = { n: 0n, e: 0 };
  const gaps: number[] = [];
  for (let k: number = 0; k < 3; k++) {
    const target: Dyadic = exact(input.targetMm[k]!),
      below: Dyadic = difference(lows[k]!, target),
      above: Dyadic = difference(target, highs[k]!);
    const gap: Dyadic =
      below.n > 0n ? below : above.n > 0n ? above : { n: 0n, e: 0 };
    squared = add(squared, product(gap, gap));
    gaps.push(outward(gap, -1));
  }
  const tolerance: Dyadic = exact(input.toleranceMm),
    minimumDistanceMm: number = Math.hypot(...gaps);
  return {
    lowerMm: [
      outward(lows[0]!, -1),
      outward(lows[1]!, -1),
      outward(lows[2]!, -1),
    ],
    upperMm: [
      outward(highs[0]!, 1),
      outward(highs[1]!, 1),
      outward(highs[2]!, 1),
    ],
    minimumDistanceMm,
    infeasibleAtTolerance:
      difference(squared, product(tolerance, tolerance)).n > 0n,
    weightSum,
    absoluteWeightSum,
    terms: combined.size,
    diagnostic:
      "Exact dyadic single-row predicate after binary64 duplicate combination; outward endpoint views and approximate distance do not certify joint fit, source support or closest-surface distance.",
  };
}
