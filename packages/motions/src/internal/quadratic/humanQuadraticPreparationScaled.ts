import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticPreparationCore } from "./IHumanQuadraticPreparationCore";
import type { IHumanQuadraticPreparationPrepared } from "./IHumanQuadraticPreparationPrepared";
import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";
import { admitHumanQuadraticProgram } from "./admitHumanQuadraticProgram";
import { equilibrateHumanQuadraticProgram } from "./equilibrateHumanQuadraticProgram";

/**
 * Admit every original entry, omit exact zeros and equilibrate P, q and A.
 *
 * Nonzero order, duplicate indices and empty rows are kept. The owner's
 * `last` preparation is reused when its data and scaling are this program's;
 * q enters the cost scaling, so a changed q also invalidates it. `fixed`
 * holds an earlier program's variable and cost scales on the same variables
 * (one optimisation's first subproblem, `IScaling`). The program is then
 * scaled by them in one pass, each row by one Ruiz step, in place of the ten
 * passes; `fixed` of another length is ignored. Returns the numeric core with
 * fresh scaled bounds and weights, and the preparation the caller passes to
 * its next program. Refuses what `admitHumanQuadraticProgram` refuses and
 * noninvertible scaling.
 */
export function humanQuadraticPreparationScaled(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  fixed?: IHumanQuadraticPreparationScaling,
  last?: IHumanQuadraticPreparationPrepared,
): {
  scaled: IHumanQuadraticBandScaled;
  prepared: IHumanQuadraticPreparationPrepared;
} {
  const admitted: ReturnType<typeof admitHumanQuadraticProgram> =
    admitHumanQuadraticProgram(problem, last);
  const lo: Float64Array = new Float64Array(problem.rows.length);
  const scaling: IHumanQuadraticPreparationScaling | undefined =
    fixed !== undefined && fixed.d.length === problem.n ? fixed : undefined;

  // A preparation equilibrated otherwise is another program's scaling,
  // however equal its data: reusing it would make the scaling depend on
  // the order of the owner's solves.
  const prepared: IHumanQuadraticPreparationPrepared =
    last === undefined || !admitted.same || !same(last.fixed, scaling)
      ? equilibrateHumanQuadraticProgram(problem, admitted, lo, last, scaling)
      : last;
  const core: IHumanQuadraticPreparationCore = prepared.core;
  const m: number = core.m;
  const hi: Float64Array = new Float64Array(m);
  const weight: Float64Array = new Float64Array(m);
  const rows: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[] =
    problem.rows;
  const e: Float64Array = core.e;
  const c: number = core.c;
  for (let r: number = 0; r < m; ++r) {
    const row: IAutoMovieMotionHumanQuadraticProgram.IRow = rows[r]!;
    const er: number = e[r]!;
    lo[r] = row.l * er;
    hi[r] = row.u * er;
    weight[r] = row.weight === undefined ? -1 : (c * row.weight) / er;
  }
  return { scaled: { ...core, lo, hi, weight }, prepared };
}

/**
 * Whether a preparation was built on the scaling a program asks for: both by
 * the ten passes, or both on equal variable and cost scales.
 */
function same(
  built: IHumanQuadraticPreparationScaling | undefined,
  asked: IHumanQuadraticPreparationScaling | undefined,
): boolean {
  if (built === undefined || asked === undefined) return built === asked;
  if (!Object.is(built.c, asked.c) || built.d.length !== asked.d.length)
    return false;
  for (let i: number = 0; i < built.d.length; ++i)
    if (!Object.is(built.d[i], asked.d[i])) return false;
  return true;
}
