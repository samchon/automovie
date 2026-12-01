import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { HumanQuadraticAdmission } from "./HumanQuadraticAdmission";
import { HumanQuadraticEquilibration } from "./HumanQuadraticEquilibration";
import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";
import type { IHumanQuadraticPreparationOwner } from "./IHumanQuadraticPreparationOwner";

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
  const core: ICore = prepared.core;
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
 * Copied dependencies and current immutable preparation for one owner.
 */
export interface IHumanQuadraticPreparationPrepared {
  /*
   * Original curvature, including its supplied row lengths.
   */
  p: Float64Array[];

  /*
   * Original linear term, since it controls cost equilibration.
   */
  q: Float64Array;

  /*
   * Original ordered nonzero coefficients, parallel to core.cols.
   */
  vals: Float64Array;

  /*
   * Equilibrated matrices, compression and scales.
   */
  core: ICore;

  /*
   * The variables' and cost's scales the core was built on (`scaled`'s
   * `fixed`), copied; absent for the ten passes.
   */
  fixed?: IHumanQuadraticPreparationScaling;

  /*
   * Disposable n-entry scaling work, fully reset before use and excluded from
   * returned scaled cores.
   */
  scaling: IPreparedScaling;
}

interface IPreparedScaling {
  /*
   * Current column-scale proposals, overwritten from curvature norms before
   * each pass.
   */
  dx: Float64Array;

  /*
   * Current curvature norms, reset to positive zero before each reduction.
   */
  curvature: Float64Array;
}
type Core = "lo" | "hi" | "weight";

/*
 * Shared scaled matrices/scales without solve-local intervals or raw loans.
 *
 * Reuses Band.IScaled's numeric representation but excludes lo/hi/weight, raw
 * layouts and lazy exceptional restoration, which belong to one-shot wrappers
 * or fixed models. Defines exactly the fields preparation retains and every
 * algebra consumer reads; the existing scaled representation remains owned by
 * Band. Uses Omit on the owning type rather than a parallel matrix contract and
 * stores no solver iterates. Names the shared numeric core and why intervals,
 * weights and original-input loans are excluded.
 */
type ICore = Omit<IHumanQuadraticBandScaled, Core>;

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
