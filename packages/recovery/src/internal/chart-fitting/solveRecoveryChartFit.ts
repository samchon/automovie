import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartBoxSolve,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSolve,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryError,
} from "../contracts";

import { solveRecoveryChartBox } from "../chart-constraints/solveRecoveryChartBox";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { deriveRecoveryGradientTolerance } from "./deriveRecoveryGradientTolerance";

/**
 * Solve the prepared chart's sparse bounded control problem and reconstruct
 * its original millimetre coefficient registry. A warm start, when supplied,
 * must address every coefficient inside the original enclosure. A failed
 * numerical proposal can retain the last qualified feasible iterate.
 */
export function solveRecoveryChartFit(
  input: IAutoMovieRecoveryChartFit.IInput,
  prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
  system: IAutoMovieRecoveryChartFitSystem.IResult,
): IAutoMovieResult<IAutoMovieRecoveryChartFitSolve.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartFitSolve.IResult | null> {
  const {
    lower,
    upper,
    origin,
    scale,
    slots,
    reduced,
  }: IAutoMovieRecoveryChartFitPrepare.IResult = prepared;
  const {
    hessian,
    rhs,
    diagnostics,
  }: IAutoMovieRecoveryChartFitSystem.IResult = system;
  const gradientTolerance: number =
    input.gradientTolerance ??
      deriveRecoveryGradientTolerance(input.toleranceMm / scale, system);
  const lo: [number, number, number] = [
    (lower[0] - origin[0]!) / scale,
    (lower[1] - origin[1]!) / scale,
    (lower[2] - origin[2]!) / scale,
  ];
  const hi: [number, number, number] = [
    (upper[0] - origin[0]!) / scale,
    (upper[1] - origin[1]!) / scale,
    (upper[2] - origin[2]!) / scale,
  ];
  function refuseInitial(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "The complete original coefficient registry satisfying the admitted affine relations.",
      reason,
      "Prolong the field over every coefficient and preserve the original relation values.",
    );
  }
  let initialValues: number[] | undefined;
  if (input.initialControlsMm) {
    if (input.initialControlsMm.length !== input.controls.length)
      return refuseInitial(
        "$input.initialControlsMm",
        { count: input.initialControlsMm.length, expected: input.controls.length },
        "Prolonged initialization must retain the complete coefficient registry",
      );
    for (const [id, point] of input.initialControlsMm.entries())
      if (point === undefined)
        return refuseInitial(`$input.initialControlsMm[${id}]`, point, "Every prolonged coefficient must be present");
    let maximumDifferenceMm: number = 0;
    let witness: number = 0;
    const initControls = input.initialControlsMm;
    for (let id: number = 0; id < reduced.expressions.length; id++) {
      const expression: (typeof reduced.expressions)[number] =
        reduced.expressions[id]!;
      const point: Readonly<AutoMovieVector3Tuple> = initControls[id]!;
      let rx: number = expression.constant[0]!;
      let ry: number = expression.constant[1]!;
      let rz: number = expression.constant[2]!;
      const terms = expression.terms;
      for (let t: number = 0; t < terms.length; t++) {
        const term = terms[t]!;
        const w: number = term.weight;
        const tp: Readonly<AutoMovieVector3Tuple> = initControls[term.id]!;
        rx += w * tp[0];
        ry += w * tp[1];
        rz += w * tp[2];
      }
      const difference: number = AutoMovieGeometryMath.hypot(
        rx - point[0],
        ry - point[1],
        rz - point[2],
      );
      if (difference > maximumDifferenceMm) {
        maximumDifferenceMm = difference;
        witness = id;
      }
    }
    diagnostics.push(
      `Prolonged initialization affine-relation maximumDifferenceMm=${maximumDifferenceMm}; binary64 measurement, not an exact-arithmetic certificate`,
    );
    if (maximumDifferenceMm > input.toleranceMm)
      return refuseInitial(
        `$input.initialControlsMm[${witness}]`,
        { differenceMm: maximumDifferenceMm, toleranceMm: input.toleranceMm },
        "Prolonged field is incompatible with the new coefficient relations at the declared tolerance",
      );
    const indep = reduced.independent;
    const ox: number = origin[0]!;
    const oy: number = origin[1]!;
    const oz: number = origin[2]!;
    initialValues = new Array<number>(3 * indep.length);
    for (let i: number = 0; i < indep.length; i++) {
      const p: Readonly<AutoMovieVector3Tuple> = initControls[indep[i]!]!;
      const base: number = 3 * i;
      initialValues[base] = (p[0] - ox) / scale;
      initialValues[base + 1] = (p[1] - oy) / scale;
      initialValues[base + 2] = (p[2] - oz) / scale;
    }
  }
  const result: ReturnType<typeof solveRecoveryChartBox> = solveRecoveryChartBox(
    {
      hessian: hessian.map((row: Map<number, number>): [number, number][] => [
        ...row,
      ]),
      rhs: [...rhs],
      lower: lo,
      upper: hi,
      maxIterations: input.maxIterations,
      gradientTolerance,
      initialValues,
    },
  );
  if (!result.success && result.value === null)
    return { ...result, value: null };
  const solved: IAutoMovieRecoveryChartBoxSolve.IResult = result.value!;
  const x: Float64Array = solved.values,
    iterations: number = solved.iterations,
    projectedGradient: number = solved.projectedGradient;
  const ox: number = origin[0]!;
  const oy: number = origin[1]!;
  const oz: number = origin[2]!;
  const lo0: number = lower[0]!;
  const lo1: number = lower[1]!;
  const lo2: number = lower[2]!;
  const hi0: number = upper[0]!;
  const hi1: number = upper[1]!;
  const hi2: number = upper[2]!;
  const controlCount: number = input.controls.length;
  const controls: Readonly<AutoMovieVector3Tuple>[] = new Array<Readonly<AutoMovieVector3Tuple>>(
    controlCount,
  );
  let dependentEnclosureViolationMm: number = 0;
  for (let id: number = 0; id < controlCount; id++) {
    const p: Readonly<AutoMovieVector3Tuple> | null = input.controls[id]!;
    let cx: number;
    let cy: number;
    let cz: number;
    if (p === null) {
      const expr = reduced.expressions[id]!;
      cx = expr.constant[0]!;
      cy = expr.constant[1]!;
      cz = expr.constant[2]!;
      const terms = expr.terms;
      for (let t: number = 0; t < terms.length; t++) {
        const term = terms[t]!;
        const w: number = term.weight;
        const base: number = 3 * slots[term.id]!;
        cx += w * (ox + scale * x[base]!);
        cy += w * (oy + scale * x[base + 1]!);
        cz += w * (oz + scale * x[base + 2]!);
      }
    } else {
      cx = p[0];
      cy = p[1];
      cz = p[2];
    }
    controls[id] = [cx, cy, cz];
    const v0: number = Math.max(lo0 - cx, cx - hi0, 0);
    const v1: number = Math.max(lo1 - cy, cy - hi1, 0);
    const v2: number = Math.max(lo2 - cz, cz - hi2, 0);
    if (v0 > dependentEnclosureViolationMm) dependentEnclosureViolationMm = v0;
    if (v1 > dependentEnclosureViolationMm) dependentEnclosureViolationMm = v1;
    if (v2 > dependentEnclosureViolationMm) dependentEnclosureViolationMm = v2;
  }
  if (dependentEnclosureViolationMm > 0)
    diagnostics.push(
      "Affine dependent controls exceed the declared enclosure; coefficients are retained without clipping",
    );

  const value: IAutoMovieRecoveryChartFitSolve.IResult = {
    lo,
    hi,
    solved,
    x,
    iterations,
    projectedGradient,
    gradientTolerance,
    controls,
    dependentEnclosureViolationMm,
  };
  return { ...result, value };
}
