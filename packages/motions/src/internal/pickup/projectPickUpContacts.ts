import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { humanQuadraticProgramSolve } from "../quadratic/humanQuadraticProgramSolve";

/**
 * TrajOpt's collision_terms.cpp keeps a row per contact. Differentiate the
 * displayed pair depths, including IK projection, with the same two probes
 * used for each coordinate of the scalar merit. A broad-phase exclusion has
 * zero penetration. A row entering the influence band only on a probe can
 * still constrain a step away from its neighbours.
 *
 * Minimise half the squared change in refinement units. Add one unit along
 * each violated normal as in the single-plane projection. If opposing rows
 * leave no room for that preference, use the exact planes. The caller caps
 * travel and checks the nonlinear fit and playback before admission.
 */
export function projectPickUpContacts(
  centre: ReadonlyMap<number, number>,
  samples: readonly ReadonlyMap<number, number>[],
  cap: number,
): Float64Array | undefined {
  if (centre.size === 0 || samples.length === 0) return undefined;
  const keys = new Set<number>(centre.keys());
  for (const sample of samples) for (const key of sample.keys()) keys.add(key);
  const n: number = samples.length / 2;
  const index: number[] = Array.from({ length: n }, (_, i) => i);
  const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [];
  const bounds: number[] = [];
  let violated: boolean = false;
  for (const key of keys) {
    const excess: number = centre.get(key) ?? 0;
    const coef: number[] = index.map((i: number): number =>
      ((samples[2 * i]!.get(key) ?? 0) - (samples[2 * i + 1]!.get(key) ?? 0)) / 2,
    );
    const norm: number = Math.hypot(...coef);
    if (!(norm > 0 &&
      Number.isFinite(norm) &&
      Number.isFinite(excess)))
      continue;
    // A distant travel limit cannot bind within the local trust region.
    if (-excess > norm * cap) continue;
    if (excess > 0) violated = true;
    bounds.push(excess);
    rows.push({
      index,
      coef,
      l: excess > 0 ? excess + norm : excess,
      u: Infinity,
    });
  }
  if (!violated) return undefined;
  if (rows.length === 1) {
    const { coef, l } = rows[0]!;
    const scale = l / Math.hypot(...coef) ** 2;
    return Float64Array.from(coef, (value) => scale * value);
  }
  const p: Float64Array[] = index.map((i: number) => {
    const diagonal = new Float64Array(n - i);
    diagonal[0] = 1;
    return diagonal;
  });
  const q = new Float64Array(n);
  const solve = (): Float64Array | undefined => {
    const state = humanQuadraticProgramSolve({ n, band: n - 1, p, q, rows });
    return state.status === "solved" || state.status === "polished"
      ? state.x
      : undefined;
  };
  const step = solve();
  if (step !== undefined) return step;
  for (let i: number = 0; i < rows.length; ++i)
    rows[i] = { ...rows[i]!, l: bounds[i]! };
  return solve();
}
