import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";

/*
 * A warm start from a saved point on a program of the same rows: the point
 * read on this program's scaling, each slack taken where the new bounds put
 * it at the point's variables (`t = b - c.x + e`, so the rows' equations
 * hold), then Mehrotra's shift of the slacks and multipliers into the
 * interior (Mehrotra 1992, "On the implementation of a primal-dual interior
 * point method", SIAM J Optim 2:575, section 7; Nocedal and Wright 2006,
 * section 14.2): with the slacks `s` (every live end's `t` and every soft
 * end's `e`) and their multipliers `z`, `s += max(-1.5 min s, 0)`, `z +=
 * max(-1.5 min z, 0)`, then `s += s.z / (2 sum z)` and `z += s.z / (2 sum
 * s)`.
 * Parameter s: The scaled program.
 * Parameter point: The saved point.
 * Parameter live: Whether each end is read.
 * Parameter soft: Whether each end is soft.
 * Parameter free: Whether each end is an equation's.
 * Parameter bound: Each end's bound, scaled.
 * Returns: The start: the solve's variables, slacks, multipliers, excesses and
 * excess multipliers, and the rows' values; undefined where the point's sizes
 * are not the program's or the shift leaves a slack or a multiplier not
 * positive, the solve then starting cold.
 */
export function humanQuadraticInteriorSessionWarm(
  s: IHumanQuadraticBandScaled,
  point: IHumanQuadraticInteriorSessionPoint,
  live: Uint8Array,
  soft: Uint8Array,
  free: Uint8Array,
  bound: Float64Array,
): IStart | undefined {
  const ends: number = live.length;
  if (point.x.length !== s.n || point.t.length !== ends) return undefined;
  const x: Float64Array = point.x.map(
    (v: number, i: number): number => v / s.d[i]!,
  );
  const t: Float64Array = new Float64Array(ends);
  const lambda: Float64Array = new Float64Array(ends);
  const e: Float64Array = new Float64Array(ends);
  const nu: Float64Array = new Float64Array(ends);
  const value: Float64Array = new Float64Array(s.m);
  for (let r: number = 0; r < s.m; ++r) {
    let sum: number = 0;
    const end: number = s.start[r + 1]!;
    for (let a: number = s.start[r]!; a < end; ++a)
      sum += s.vals[a]! * x[s.cols[a]!]!;
    value[r] = sum;
  }

  // The slacks at the new bounds and the multipliers on this scaling.
  let least: number = Infinity;
  let fewest: number = Infinity;
  for (let j: number = 0; j < ends; ++j) {
    if (live[j] === 0) continue;
    const scale: number = s.e[j >> 1]!;
    lambda[j] = (s.c * point.lambda[j]!) / scale;
    if (free[j] === 1) continue;
    if (soft[j] === 1) {
      e[j] = scale * point.e[j]!;
      nu[j] = (s.c * point.nu[j]!) / scale;
      least = Math.min(least, e[j]!);
      fewest = Math.min(fewest, nu[j]!);
    }
    const c: number = (j & 1) === 0 ? value[j >> 1]! : -value[j >> 1]!;
    t[j] = bound[j]! - c + e[j]!;
    least = Math.min(least, t[j]!);
    fewest = Math.min(fewest, lambda[j]!);
  }
  if (least === Infinity) return undefined;

  // Mehrotra's shift into the interior.
  const primal: number = Math.max(-1.5 * least, 0);
  const dual: number = Math.max(-1.5 * fewest, 0);
  let product: number = 0;
  let slacks: number = 0;
  let multipliers: number = 0;
  for (let j: number = 0; j < ends; ++j) {
    if (live[j] === 0 || free[j] === 1) continue;
    product += (t[j]! + primal) * (lambda[j]! + dual);
    slacks += t[j]! + primal;
    multipliers += lambda[j]! + dual;
    if (soft[j] !== 1) continue;
    product += (e[j]! + primal) * (nu[j]! + dual);
    slacks += e[j]! + primal;
    multipliers += nu[j]! + dual;
  }
  if (slacks <= 0 || multipliers <= 0) return undefined;
  const towardSlack: number = primal + (0.5 * product) / multipliers;
  const towardMultiplier: number = dual + (0.5 * product) / slacks;
  let interior: boolean = true;
  for (let j: number = 0; j < ends; ++j) {
    if (live[j] === 0 || free[j] === 1) continue;
    t[j] = t[j]! + towardSlack;
    lambda[j] = lambda[j]! + towardMultiplier;
    if (t[j]! <= 0 || lambda[j]! <= 0) interior = false;
    if (soft[j] === 0) continue;
    e[j] = e[j]! + towardSlack;
    nu[j] = nu[j]! + towardMultiplier;
    if (e[j]! <= 0 || nu[j]! <= 0) interior = false;
  }
  return interior ? { x, t, lambda, e, nu, value } : undefined;
}

/*
 * A warm start, each list owned by the solve that takes it.
 */
interface IStart {
  x: Float64Array;
  t: Float64Array;
  lambda: Float64Array;
  e: Float64Array;
  nu: Float64Array;
  value: Float64Array;
}
