import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { HumanQuadraticAdmission } from "./HumanQuadraticAdmission";
import { HumanQuadraticEquilibration } from "./HumanQuadraticEquilibration";
import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";
import type { IHumanQuadraticPreparationOwner } from "./IHumanQuadraticPreparationOwner";
import type { IHumanQuadraticPreparationPrepared } from "./IHumanQuadraticPreparationPrepared";
import type { IHumanQuadraticPreparationCore } from "./IHumanQuadraticPreparationCore";

/*
 * Admit every original entry, omit exact zero coefficients and equilibrate P,
 * q and A. Nonzero order, duplicate indices and empty rows are preserved. The
 * owner's last preparation is reused when its data and the scaling it was
 * built on are this program's; q participates in the cost scaling and
 * therefore also invalidates preparation when it changes.
 * Parameter problem: The convex banded program; bounds may be infinite on their
 * absent sides.
 * Parameter fixed: The variables' and the cost's scales of an earlier program of
 * the same variables (one optimisation's first subproblem, `IScaling`): the
 * program is then scaled by them in one pass and each row by one Ruiz row
 * step on them, in place of the ten passes; ignored when its length is not
 * the program's. Absent, the ten passes run.
 * Parameter owner: The caller's record of its last preparation, read as the
 * candidate and replaced by this one; absent, nothing is shared or kept.
 * Returns: The numeric core with fresh scaled bounds and weights.
 * For malformed or nonfinite data, an original row
 * outside the band, or noninvertible scaling.
 */
export function humanQuadraticPreparationScaled(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  fixed?: IHumanQuadraticPreparationScaling,
  owner?: IHumanQuadraticPreparationOwner,
): IHumanQuadraticBandScaled {
  let prepared: IHumanQuadraticPreparationPrepared | undefined = owner?.prepared;
  const admitted: ReturnType<typeof HumanQuadraticAdmission> =
    HumanQuadraticAdmission(problem, prepared);
  const lo: Float64Array = new Float64Array(problem.rows.length);
  const scaling: IHumanQuadraticPreparationScaling | undefined =
    fixed !== undefined && fixed.d.length === problem.n ? fixed : undefined;

  // A preparation equilibrated otherwise is another program's scaling,
  // however equal its data: reusing it would make the scaling depend on
  // the order of the owner's solves.
  if (
    prepared === undefined ||
    !admitted.same ||
    !same(prepared.fixed, scaling)
  )
    prepared = HumanQuadraticEquilibration(problem, admitted, lo, prepared, scaling);
  const core: IHumanQuadraticPreparationCore = prepared.core;
  const hi: Float64Array = new Float64Array(core.m);
  const weight: Float64Array = new Float64Array(core.m);
  problem.rows.forEach(
    (row: IAutoMovieMotionHumanQuadraticProgram.IRow, r: number): void => {
      lo[r] = row.l * core.e[r]!;
      hi[r] = row.u * core.e[r]!;
      weight[r] =
        row.weight === undefined ? -1 : (core.c * row.weight) / core.e[r]!;
    },
  );
  if (owner !== undefined) owner.prepared = prepared;
  return { ...core, lo, hi, weight };
}

/*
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
