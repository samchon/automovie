import type { IHumanQuadraticBandResiduals } from "./IHumanQuadraticBandResiduals";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import { prepareHumanQuadraticConstraintProductRow } from "./prepareHumanQuadraticConstraintProductRow";
import { prepareHumanQuadraticCurvature } from "./prepareHumanQuadraticCurvature";

/**
 * The original scaled and unscaled OSQP residuals and normalization values.
 * Parameter s: Admitted scaled matrices, positive scales and unchanged original
 * layouts; its intervals are not read.
 * Returns: The reader of fresh diagnostics from the current scaled variables,
 * row values and multipliers, and the polishing products of those same
 * variables and multipliers, where they are known.
 */
export function prepareHumanQuadraticResiduals(
  s: IHumanQuadraticBandScaled,
): (
  x: Float64Array,
  z: Float64Array,
  y: Float64Array,
  known?: IKnown,
) => IHumanQuadraticBandResiduals {
  const { n, m, e, q, unscale, qNorm, unscaledQNorm }: IHumanQuadraticBandScaled =
    s;
  const products: readonly ReturnType<
    typeof prepareHumanQuadraticConstraintProductRow
  >[] = Array.from({ length: m }, (_: unknown, r: number) =>
    prepareHumanQuadraticConstraintProductRow(s, r),
  );
  const curvature: ReturnType<typeof prepareHumanQuadraticCurvature> =
    prepareHumanQuadraticCurvature(s);
  return (
    x: Float64Array,
    z: Float64Array,
    y: Float64Array,
    known?: IKnown,
  ): IHumanQuadraticBandResiduals => {
    const out: IHumanQuadraticBandResiduals = {
      primal: 0,
      primalScale: 0,
      dual: 0,
      dualScale: unscaledQNorm,
      scaledPrimal: 0,
      scaledPrimalScale: 0,
      scaledDual: 0,
      scaledDualScale: qNorm,
    };
    const aty: Float64Array =
      known === undefined ? new Float64Array(n) : known.transpose;
    for (let r: number = 0; r < m; ++r) {
      const ax: number =
        known === undefined ? products[r]!(x, y[r]!, aty) : known.rows[r]!;
      const scale: number = e[r]!;
      const error: number = Math.abs(ax - z[r]!);
      const magnitude: number = Math.abs(ax);
      const split: number = Math.abs(z[r]!);
      out.scaledPrimal = Math.max(out.scaledPrimal, error);
      out.scaledPrimalScale = Math.max(
        out.scaledPrimalScale,
        magnitude,
        split,
      );
      out.primal = Math.max(out.primal, error / scale);
      out.primalScale = Math.max(
        out.primalScale,
        magnitude / scale,
        split / scale,
      );
    }
    const px: Float64Array = new Float64Array(n);
    curvature(x, px);
    for (let i: number = 0; i < n; ++i) {
      const back: number = unscale[i]!;
      const r: number = px[i]! + q[i]! + aty[i]!;
      const error: number = Math.abs(r);
      const curved: number = Math.abs(px[i]!);
      const transpose: number = Math.abs(aty[i]!);
      out.scaledDual = Math.max(out.scaledDual, error);
      out.scaledDualScale = Math.max(out.scaledDualScale, curved, transpose);
      out.dual = Math.max(out.dual, error * back);
      out.dualScale = Math.max(out.dualScale, curved * back, transpose * back);
    }
    return out;
  };
}

/**
 * The products of known variables and multipliers.
 */
interface IKnown {
  /**
   * Each row's product with the variables.
   */
  rows: Float64Array;

  /**
   * The rows' transpose's product with the multipliers.
   */
  transpose: Float64Array;
}
