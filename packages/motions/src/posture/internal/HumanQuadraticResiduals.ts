import { humanQuadraticConstraintProductRow } from "./humanQuadraticConstraintProductRow";
import { humanQuadraticCurvature } from "./humanQuadraticCurvature";
import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";
import type { IHumanQuadraticBandResiduals } from "./IHumanQuadraticBandResiduals";
import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";

/*
 * The original scaled and unscaled OSQP residuals and normalization values.
 * Parameter s: Admitted scaled matrices, current intervals, positive scales and
 * unchanged borrowed or copied original layouts.
 * Parameter x: Current scaled variables, distinct from workspace buffers.
 * Parameter z: Current scaled row values.
 * Parameter y: Current scaled multipliers.
 * Parameter work: Disposable products and borrowed diagnostics for this solve.
 * Parameter known: Immediate polishing products for these unchanged x/y/A.
 * Returns: Borrowed diagnostics, overwritten by the next check.
 */
export function HumanQuadraticResiduals(
  s: IHumanQuadraticBandScaled,
  x: Float64Array,
  z: Float64Array,
  y: Float64Array,
  work: IHumanQuadraticWorkspaceWork,
  known?: Pick<IHumanQuadraticWorkspaceWork, HumanQuadraticResidualsKnown>,
): IHumanQuadraticBandResiduals {
  const out: IHumanQuadraticBandResiduals = work.residuals;
  out.primal = 0;
  out.primalScale = 0;
  out.dual = 0;
  out.dualScale = s.unscaledQNorm;
  out.scaledPrimal = 0;
  out.scaledPrimalScale = 0;
  out.scaledDual = 0;
  out.scaledDualScale = s.qNorm;
  const aty: Float64Array =
    known === undefined ? work.transpose : known.transpose;
  if (known === undefined) aty.fill(0);
  for (let r: number = 0; r < s.m; ++r) {
    const ax: number =
      known === undefined
        ? humanQuadraticConstraintProductRow(s, r, x, y[r]!, aty)
        : known.rows[r]!;
    const e: number = s.e[r]!;
    const error: number = Math.abs(ax - z[r]!);
    const magnitude: number = Math.abs(ax);
    const split: number = Math.abs(z[r]!);
    out.scaledPrimal = Math.max(out.scaledPrimal, error);
    out.scaledPrimalScale = Math.max(out.scaledPrimalScale, magnitude, split);
    out.primal = Math.max(out.primal, error / e);
    out.primalScale = Math.max(out.primalScale, magnitude / e, split / e);
  }
  const px: Float64Array = work.curvature;
  humanQuadraticCurvature(s, x, px);
  for (let i: number = 0; i < s.n; ++i) {
    const unscale: number = s.unscale[i]!;
    const r: number = px[i]! + s.q[i]! + aty[i]!;
    const error: number = Math.abs(r);
    const curvature: number = Math.abs(px[i]!);
    const transpose: number = Math.abs(aty[i]!);
    out.scaledDual = Math.max(out.scaledDual, error);
    out.scaledDualScale = Math.max(out.scaledDualScale, curvature, transpose);
    out.dual = Math.max(out.dual, error * unscale);
    out.dualScale = Math.max(
      out.dualScale,
      curvature * unscale,
      transpose * unscale,
    );
  }
  return out;
}

type HumanQuadraticResidualsKnown = "rows" | "transpose";
