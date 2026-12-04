import { HUMAN_SEIDEL_ABS_TOLERANCE } from "./HUMAN_SEIDEL_ABS_TOLERANCE";
import { HUMAN_SEIDEL_REL_TOLERANCE } from "./HUMAN_SEIDEL_REL_TOLERANCE";
import type { IHumanSeidelFeasible1 } from "./IHumanSeidelFeasible1";
import type { IHumanSeidelInfeasible } from "./IHumanSeidelInfeasible";

/**
 * Seidel's linear program in one variable as TOPP-RA's default solver solves
 * it, ported from github.com/hungpham2511/toppra
 * cpp/src/toppra/solver/seidel-internal.hpp (`solve_lp1d`) at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338 (MIT, Copyright (c) 2017 Hung
 * Pham): `max v[0] x + v[1]` subject to `A [x 1] <= 0`, a row `[a, b]` being
 * `a x + b <= 0` (Seidel 1991, Discrete Comput. Geom. 6:423).
 * Parameter v: The objective.
 * Parameter A: The rows.
 * Returns: The optimum, or infeasibility.
 */
export function solveHumanSeidel1(
  v: Readonly<[number, number]>,
  A: readonly [number, number][],
): IHumanSeidelFeasible1 | IHumanSeidelInfeasible {
  let curMin: number = -Infinity;
  let curMax: number = Infinity;
  const maximize: boolean = v[0] > 0;
  for (const [a, b] of A) {
    if (b * HUMAN_SEIDEL_REL_TOLERANCE > Math.abs(a)) {
      if (Math.abs(a) === 0 && b < HUMAN_SEIDEL_ABS_TOLERANCE) continue;
      return { feasible: false };
    }
    if (a > 0) {
      if (a * curMax + b > 0) curMax = Math.min(-b / a, curMax);
    } else if (a < 0 && a * curMin + b > 0) curMin = Math.max(-b / a, curMin);
  }

  // Bounds crossed by no more than twice the absolute tolerance are widened
  // so that rounding alone does not make the program infeasible.
  if (curMax < curMin && curMin - curMax < 2 * HUMAN_SEIDEL_ABS_TOLERANCE) {
    curMin -= HUMAN_SEIDEL_ABS_TOLERANCE;
    curMax += HUMAN_SEIDEL_ABS_TOLERANCE;
  }
  if (
    curMin - curMax >
      Math.max(Math.abs(curMin), Math.abs(curMax)) *
        HUMAN_SEIDEL_REL_TOLERANCE ||
    curMin === Infinity ||
    curMax === -Infinity
  )
    return { feasible: false };

  if (v[0] === 0) {
    if (curMin !== -Infinity)
      return curMax !== Infinity
        ? { feasible: true, optvar: curMax / 2 + curMin / 2 }
        : { feasible: true, optvar: curMin };
    return { feasible: true, optvar: curMax };
  }
  return { feasible: true, optvar: maximize ? curMax : curMin };
}
