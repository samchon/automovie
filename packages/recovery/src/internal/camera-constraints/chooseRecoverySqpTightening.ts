import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieSimplexAtom,
} from "@automovie/interface";
import type { IAutoMovieRecoverySqpTightening } from "../contracts";

/**
 * Choose strict inward margin for selected affine constraints against the
 * mixed step's physical objective descent.
 *
 * The margin is at most a power of the step length. For the corrected step to
 * keep the fast local convergence, Lawrence and Tits require a power between
 * two and three, so that the margin vanishes faster than the curvature of the
 * constraints and slower than the third order that the correction ignores.
 *
 * @reference [Lawrence and Tits 2001](https://doi.org/10.1137/S1052623498344562): the power of the inward margin
 */
export function chooseRecoverySqpTightening(
  rows: readonly IAutoMovieSimplexAtom[],
  selected: readonly number[],
  multipliers: readonly number[],
  mixed: readonly number[],
  sqpNorm: number,
  mixedNorm: number,
): IAutoMovieRecoverySqpTightening {
  if (
    rows.length < 1 ||
    mixed.length < 1 ||
    selected.length !== multipliers.length ||
    sqpNorm <= 0 ||
    sqpNorm >= 1
  )
    throw new Error(
      "camera-sqp: admitted correction rows, dual and directions required",
    );
  const original: number = AutoMovieGeometryMath.pow(mixedNorm, MARGIN_POWER);
  const result: IAutoMovieRecoverySqpTightening = {
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    ceiling: original !== Infinity ? original : null,
    value: null,
    descent: null,
    multiplierPrice: null,
    reason: "tightening-unresolved",
  };
  const objective: IAutoMovieSimplexAtom = rows[0]!;
  if (objective.indices.length !== objective.values.length)
    throw new Error("camera-sqp: admitted physical objective required");
  let slope: number = 0;
  for (let at: number = 0; at < objective.indices.length; at++) {
    const axis: number = objective.indices[at]!,
      coefficient: number = objective.values[at]!;
    if (axis < 0 || axis >= mixed.length)
      throw new Error("camera-sqp: physical objective coordinates required");
    slope += coefficient * mixed[axis]!;
  }
  const descent: number = -slope;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  const unbounded: boolean = Math.abs(descent) === Infinity;
  result.descent = unbounded ? null : descent;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (original <= 0 || original === Infinity) return result;
  if (descent <= 0 || unbounded) {
    result.reason = "descent-unresolved";
    return result;
  }
  let price: number = 0,
    previous: number = 0;
  for (let at: number = 0; at < selected.length; at++) {
    const index: number = selected[at]!,
      multiplier: number = multipliers[at]!;
    if (index <= previous || index >= rows.length || multiplier < 0)
      throw new Error("camera-sqp: ordered original correction dual required");
    previous = index;
    const row: IAutoMovieSimplexAtom = rows[index]!;
    if (row.indices.length !== row.values.length)
      throw new Error("camera-sqp: admitted physical correction row required");
    let norm: number = 0;
    for (let entry: number = 0; entry < row.values.length; entry++) {
      const axis: number = row.indices[entry]!,
        coefficient: number = row.values[entry]!;
      if (axis < 0 || axis >= mixed.length)
        throw new Error("camera-sqp: physical correction row required");
      norm = AutoMovieGeometryMath.hypot(norm, coefficient);
    }
    const product: number = multiplier * norm;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      norm <= 0 ||
      norm === Infinity ||
      product === Infinity ||
      (multiplier > 0 && product <= 0)
    ) {
      result.reason = "multiplier-price-unresolved";
      return result;
    }
    price += product;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (price === Infinity) {
      result.reason = "multiplier-price-unresolved";
      return result;
    }
  }
  result.multiplierPrice = price;
  if (price === 0) {
    result.value = original;
    result.reason = "zero-multiplier-price";
    return result;
  }
  const available: number = Math.sqrt(sqpNorm) * descent,
    cap: number = available / price;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (
    available <= 0 ||
    available === Infinity ||
    cap <= 0 ||
    cap === Infinity
  ) {
    result.reason = "cap-unresolved";
    return result;
  }
  result.value = Math.min(original, cap);
  result.reason = cap < original ? "objective-cap" : "original-ceiling";
  return result;
}

/** The middle of the open interval from two to three. */
const MARGIN_POWER: number = 2.5;
