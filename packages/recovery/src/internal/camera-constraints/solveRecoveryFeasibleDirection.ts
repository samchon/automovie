import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleArithmetic,
  IAutoMovieRecoveryFeasibleDirection,
  IAutoMovieResult,
  IAutoMovieSimplexAtom,
  IAutoMovieSimplexBudget,
  IAutoMovieSimplexMinimum,
} from "@automovie/interface";

import { measureRecoveryFeasibleArithmetic } from "./measureRecoveryFeasibleArithmetic";

/** Solve the tilted direction model in a common metric chart. */
export function solveRecoveryFeasibleDirection(
  width: number,
  rows: readonly IAutoMovieSimplexAtom[],
  tolerance: number,
  budget: IAutoMovieSimplexBudget,
  charge: AutoMovieRecoveryBudgetCallback.Charge = (): undefined => undefined,
): IAutoMovieResult<IAutoMovieRecoveryFeasibleDirection, IAutoMovieRecoveryError.ISceneBudget, null> {
  const metadataWork: number = 4 * rows.length;
  if (metadataWork >= budget.maxWork)
    throw new Error("camera-feasible: bounded metadata admission required");
  const sized: ReturnType<typeof charge> = charge(metadataWork);
  if (sized?.success === false) return sized;
  if (rows[0]?.offset !== 0)
    throw new Error(
      "camera-feasible: objective first and feasible constraint offsets required",
    );
  let totalIndices: number = 0;
  for (let at: number = 0; at < rows.length; at++) {
    const row: IAutoMovieSimplexAtom = rows[at]!;
    if (row.offset < 0)
      throw new Error(
        "camera-feasible: objective first and feasible constraint offsets required",
      );
    totalIndices += row.indices.length;
  }
  const certificateWork: number =
    256 * totalIndices + 1024 * rows.length + 128 * width + 1024;
  if (
    metadataWork + certificateWork >= budget.maxWork ||
    width + 128 >= budget.maxEntries
  )
    throw new Error("camera-feasible: complete certificate work required");
  const solved: IAutoMovieResult<IAutoMovieSimplexMinimum, IAutoMovieRecoveryError.ISceneBudget, null> =
    AutoMovieGeometryMath.minimizeSimplexQuadratic(
      width,
      rows,
      tolerance,
      {
        ...budget,
        maxWork: budget.maxWork - metadataWork - certificateWork,
        maxEntries: budget.maxEntries - width - 128,
      },
      { charge },
    );
  if (!solved.success) return solved;
  const solution: IAutoMovieSimplexMinimum = solved.value;
  const charged: ReturnType<typeof charge> = charge(certificateWork);
  if (charged?.success === false) return charged;
  const reconstruction: IAutoMovieRecoveryFeasibleArithmetic =
    measureRecoveryFeasibleArithmetic(rows, solution);
  const agg: number[] = solution.aggregate;
  const weights: readonly number[] = solution.weights;
  const step: number[] = new Array<number>(width);
  let stationarityScale: number = 0;
  let stepUnbounded: boolean = false;
  let objective: number = -solution.minimumPrice;
  const gamma: number = objective;
  // The minimizer transfers this owned array; reuse it for an independent
  // original-QP stationarity reconstruction without another width allocation.
  for (let axis: number = 0; axis < width; axis++) {
    const s: number = -agg[axis]!;
    step[axis] = s;
    agg[axis] = s;
    const absS: number = Math.abs(s);
    if (absS > stationarityScale) stationarityScale = absS;
    if (absS === Infinity) stepUnbounded = true;
    objective += 0.5 * s * s;
  }
  const absGamma: number = Math.abs(gamma);
  let maximumViolation: number = 0,
    complementarity: number = 0,
    arithmeticAllowance: number = 0;
  let rowsQualified: boolean = true,
    reconstructionRowsQualified: boolean = true;
  let sum: number = 0;
  let allWeightsNonNegative: boolean = true;
  const adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  for (let at: number = 0; at < rows.length; at++) {
    const row: IAutoMovieSimplexAtom = rows[at]!;
    const indices = row.indices;
    const values = row.values;
    const len: number = indices.length;
    const wAt: number = weights[at]!;
    sum += wAt;
    if (wAt < 0) allWeightsNonNegative = false;
    let slack: number = -gamma - row.offset;
    let absoluteTerms: number = absGamma + row.offset;
    let rowNorm: number = 0;
    let rowMaximum: number = 0;
    for (let entry: number = 0; entry < len; entry++) {
      const axis: number = indices[entry]!;
      const val: number = values[entry]!;
      const prod: number = val * step[axis]!;
      slack += prod;
      absoluteTerms += Math.abs(prod);
      rowNorm = adjacentFloat64(rowNorm + Math.abs(val), true);
      const weighted: number = wAt * val;
      agg[axis] = agg[axis]! + weighted;
      const absW: number = Math.abs(weighted);
      if (absW > rowMaximum) rowMaximum = absW;
    }
    const allowance: number = 64 * Number.EPSILON * (len + 1) * absoluteTerms;
    const reconstructionAllowance: number = adjacentFloat64(
      allowance +
        adjacentFloat64(
          adjacentFloat64(rowNorm * reconstruction.aggregate, true) +
            reconstruction.minimumPrice,
          true,
        ),
      true,
    );
    if (allowance > arithmeticAllowance) arithmeticAllowance = allowance;
    const absComp: number = Math.abs(wAt * slack);
    // An overflowing allowance bounds nothing, so it qualifies no row.
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    rowsQualified &&=
      allowance !== Infinity &&
      reconstructionAllowance !== Infinity &&
      slack <= tolerance + allowance &&
      absComp <= tolerance + allowance;
    reconstructionRowsQualified &&=
      slack <= tolerance + reconstructionAllowance &&
      absComp <=
        tolerance +
          adjacentFloat64(
            (wAt > 1 ? wAt : 1) * reconstructionAllowance,
            true,
          );
    stationarityScale += rowMaximum;
    if (slack > maximumViolation) maximumViolation = slack;
    if (absComp > complementarity) complementarity = absComp;
  }
  let stationarityResidual: number = 0;
  for (let axis: number = 0; axis < width; axis++) {
    const absA: number = Math.abs(agg[axis]!);
    if (absA > stationarityResidual) stationarityResidual = absA;
  }
  const stationarityAllowance: number =
    64 * Number.EPSILON * (rows.length + 1) * stationarityScale;
  const roundoffCandidate: boolean =
    solution.termination === "stalled" &&
    solution.gap <= tolerance + reconstruction.gap;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  const numericalChecks: boolean =
    !stepUnbounded &&
    absGamma !== Infinity &&
    Math.abs(objective) !== Infinity &&
    Math.abs(maximumViolation) !== Infinity &&
    Math.abs(complementarity) !== Infinity &&
    Math.abs(sum - 1) <= 64 * Number.EPSILON * rows.length &&
    stationarityAllowance !== Infinity &&
    stationarityResidual <= tolerance + stationarityAllowance &&
    allWeightsNonNegative;
  const gapUpperBound: number = AutoMovieGeometryMath.adjacentFloat64(
    solution.gap + reconstruction.gap,
    true,
  );
  const value: IAutoMovieRecoveryFeasibleDirection = {
    termination: solution.termination,
    step,
    gamma,
    multipliers: solution.weights,
    objective,
    gap: solution.gap,
    maximumViolation,
    complementarity,
    arithmeticAllowance,
    simplexResidual: Math.abs(sum - 1),
    stationarityResidual,
    stationarityAllowance,
    returnedRowsQualified: rowsQualified,
    reconstructionRowsQualified,
    aggregateAllowance: reconstruction.aggregate,
    minimumPriceAllowance: reconstruction.minimumPrice,
    gapAllowance: reconstruction.gap,
    gapUpperBound,
    exactGapTargetMet: gapUpperBound <= tolerance,
    roundoffLimited:
      roundoffCandidate && numericalChecks && reconstructionRowsQualified,
    certified:
      numericalChecks &&
      ((solution.converged && rowsQualified) ||
        (roundoffCandidate && reconstructionRowsQualified)),
    iterations: solution.iterations,
    work: metadataWork + solution.work + certificateWork,
  };
  return { success: true, value };
}
