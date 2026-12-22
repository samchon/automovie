import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { streamRecoveryChartFitRows } from "./streamRecoveryChartFitRows";

/**
 * Assemble weighted sparse normal equations from admitted chart
 * correspondence rows. Include optional signed physical-gradient observations
 * in the same declared units. Keep rank results and unsupported information
 * separate from the numerical system. Refuse unrepresentable rows at their source.
 */
export function createRecoveryChartFitSystem(
  input: IAutoMovieRecoveryChartFit.IInput,
  prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
): IAutoMovieResult<IAutoMovieRecoveryChartFitSystem.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  const {
    lower,
    upper,
    origin,
    scale,
    slots,
    maximumRowBudget,
    reduced,
    unknowns,
    normalizedConstants,
    totalWeight,
  }: IAutoMovieRecoveryChartFitPrepare.IResult = prepared;
  const diagonal: Float64Array = new Float64Array(unknowns);
  const hessian: Map<number, number>[] = Array.from(
    { length: unknowns },
    (): Map<number, number> => new Map(),
  );
  const rhs: Float64Array = new Float64Array(3 * unknowns);
  const termVals: Float64Array = new Float64Array(unknowns);
  const termMark: Uint8Array = new Uint8Array(unknowns);
  const termIds: Int32Array = new Int32Array(unknowns);
  const origin0: number = origin[0]!;
  const origin1: number = origin[1]!;
  const origin2: number = origin[2]!;
  let maximumRowTerms: number = 0,
    physicalJetRows: number = 0,
    leastSquaresConstant: number = 0;
  for (let index: number = 0; index < input.observations.length; index++) {
    const sample = input.observations[index]!;
    const pt = sample.pointMm;
    if (
      !Number.isSafeInteger(sample.patch) ||
      sample.patch < 0 ||
      sample.patch >= input.patches.length ||
      pt[0]! < lower[0]! ||
      pt[0]! > upper[0]! ||
      pt[1]! < lower[1]! ||
      pt[1]! > upper[1]! ||
      pt[2]! < lower[2]! ||
      pt[2]! > upper[2]! ||
      sample.weight <= 0 ||
      sample.u < 0 ||
      sample.u > 1 ||
      sample.v < 0 ||
      sample.v > 1
    )
      return refuseRecoveryAdmission(
        `$input.observations[${index}]`, sample,
        "A positive-weight chart-local correspondence inside the prepared enclosure.",
        "Chart-local point correspondences are required",
        "Supply the original observation for this prepared fit.",
      );
    const controlIds = input.patches[sample.patch]!.controlIds;
    for (const result of streamRecoveryChartFitRows(
      sample,
      `$input.observations[${index}]`,
    )) {
      if (!result.success) return result;
      const row: NonNullable<typeof result.value> = result.value;
      if (row.kind === "physical-gradient") physicalJetRows++;
      const rowTarget = row.targetMm;
      let t0: number = (rowTarget[0]! - origin0 * row.mass) / scale;
      let t1: number = (rowTarget[1]! - origin1 * row.mass) / scale;
      let t2: number = (rowTarget[2]! - origin2 * row.mass) / scale;
      let termCount: number = 0;
      for (let at: number = 0; at < 16; at++) {
        const id: number = controlIds[at]!,
          value: number = row.coefficients[at]!;
        const exprTerms = reduced.expressions[id]!.terms;
        for (let ti: number = 0; ti < exprTerms.length; ti++) {
          const term = exprTerms[ti]!;
          const slot: number = slots[term.id]!;
          if (termMark[slot] === 0) {
            termMark[slot] = 1;
            termIds[termCount++] = slot;
            termVals[slot] = value * term.weight;
          } else {
            termVals[slot] = termVals[slot]! + value * term.weight;
          }
        }
        const nc = normalizedConstants[id]!;
        t0 -= value * nc[0]!;
        t1 -= value * nc[1]!;
        t2 -= value * nc[2]!;
      }
      const weight: number = sample.weight / totalWeight;
      if (termCount > maximumRowTerms) maximumRowTerms = termCount;
      if (maximumRowTerms > maximumRowBudget) {
        for (let i: number = 0; i < termCount; i++) termMark[termIds[i]!] = 0;
        return refuseRecoveryAdmission(
          "$input.relationBudget.maxRowTerms",
          { observation: index, kind: row.kind, terms: maximumRowTerms, limit: maximumRowBudget },
          "A reduced row within its declared term limit.",
          "Reduced observation stencil exceeds its explicit assembly-work budget",
          "Raise the work limit or reduce active terms in this observation's relations.",
        );
      }
      if (weight <= 0) {
        for (let i: number = 0; i < termCount; i++) termMark[termIds[i]!] = 0;
        return refuseRecoveryAdmission(
          `$input.observations[${index}].weight`, sample.weight,
          "A positive representable normalized observation weight.",
          "An observation weight cannot be represented after normalization",
          "Adjust the observation weights to a common representable scale.",
        );
      }
      leastSquaresConstant += 0.5 * weight * (t0 * t0 + t1 * t1 + t2 * t2);
      for (let i: number = 0; i < termCount; i++) {
        const id: number = termIds[i]!,
          value: number = termVals[id]!;
        const wv: number = weight * value;
        const rOff: number = 3 * id;
        rhs[rOff] = rhs[rOff]! + wv * t0;
        rhs[rOff + 1] = rhs[rOff + 1]! + wv * t1;
        rhs[rOff + 2] = rhs[rOff + 2]! + wv * t2;
        const hRow: Map<number, number> = hessian[id]!;
        // One unordered product supplies both reciprocal Gram entries bit for bit.
        for (let j: number = i; j < termCount; j++) {
          const other: number = termIds[j]!,
            contribution: number = wv * termVals[other]!;
          const next: number = (hRow.get(other) ?? 0) + contribution;
          hRow.set(other, next);
          if (other !== id) hessian[other]!.set(id, next);
        }
      }
      for (let i: number = 0; i < termCount; i++) termMark[termIds[i]!] = 0;
    }
  }
  hessian.forEach((row: Map<number, number>, i: number): void => {
    diagonal[i] = row.get(i) ?? 0;
  });
  const diagnostics: string[] = [
    "Numerical normal-equation rank is not an exact rank or continuous source-distance certificate; chart injectivity remains separate.",
  ];
  const unseen: number = [...diagonal].filter(
    (x: number): boolean => x === 0,
  ).length;
  if (unseen)
    diagnostics.push(
      `${unseen} unknown controls have no nonzero observation basis support`,
    );
  // A separate data-row calculation avoids inferring data conditioning from H=A^TWA.
  const orthogonal: Float64Array[] = [];
  let qrWork: number = 0,
    qrMaximum: number = 0,
    qrMinimum: number = Infinity,
    dataRowRank: number | null = 0;
  const qrTolerance: number =
    Number.EPSILON *
    Math.max(1, unknowns, input.observations.length + physicalJetRows);
  const diagSqrt: Float64Array = new Float64Array(unknowns);
  for (let i: number = 0; i < unknowns; i++)
    if (diagonal[i]! > 0) diagSqrt[i] = Math.sqrt(diagonal[i]!);
  const qrVector: Float64Array = new Float64Array(unknowns);
  const qrObsCount: number = unknowns > 512 ? 0 : input.observations.length;
  rankRows: for (let index: number = 0; index < qrObsCount; index++) {
    const sample = input.observations[index]!;
    const controlIds = input.patches[sample.patch]!.controlIds;
    for (
      const result of
      streamRecoveryChartFitRows(sample, `$input.observations[${index}]`)
    ) {
      if (!result.success) return result;
      const row: NonNullable<typeof result.value> = result.value;
      if (orthogonal.length === unknowns) break rankRows;
      if (qrWork + 4 * unknowns * orthogonal.length > 50_000_000) {
        dataRowRank = null;
        break rankRows;
      }
      qrVector.fill(0);
      const weight: number = Math.sqrt(sample.weight / totalWeight);
      for (let at: number = 0; at < 16; at++) {
        const id: number = controlIds[at]!;
        const exprTerms = reduced.expressions[id]!.terms;
        const wc: number = weight * row.coefficients[at]!;
        for (let ti: number = 0; ti < exprTerms.length; ti++) {
          const term = exprTerms[ti]!;
          const slot: number = slots[term.id]!;
          const ds: number = diagSqrt[slot]!;
          if (ds > 0)
            qrVector[slot] = qrVector[slot]! + (wc * term.weight) / ds;
        }
      }
      const initial: number = Math.hypot(...qrVector);
      if (initial > qrMaximum) qrMaximum = initial;
      for (let pass: number = 0; pass < 2; pass++)
        for (let qi: number = 0; qi < orthogonal.length; qi++) {
          const q: Float64Array = orthogonal[qi]!;
          let dot: number = 0;
          for (let i: number = 0; i < unknowns; i++) dot += q[i]! * qrVector[i]!;
          for (let i: number = 0; i < unknowns; i++) qrVector[i] = qrVector[i]! - dot * q[i]!;
          qrWork += 2 * unknowns;
        }
      const length: number = Math.hypot(...qrVector);
      if (length > qrTolerance * qrMaximum) {
        if (length < qrMinimum) qrMinimum = length;
        const unit: Float64Array = new Float64Array(unknowns);
        for (let i: number = 0; i < unknowns; i++) unit[i] = qrVector[i]! / length;
        orthogonal.push(unit);
      }
      dataRowRank = orthogonal.length;
    }
  }
  if (unknowns > 512) dataRowRank = null;
  const dataQrDiagonalRatio: number | null =
    dataRowRank === null
      ? null
      : unknowns === 0
        ? 1
        : qrMaximum > 0 && orthogonal.length > 0
          ? qrMinimum / qrMaximum
          : 0;
  if (dataRowRank === null)
    diagnostics.push(
      unknowns > 512
        ? "Column-scaled data-row QR exceeds its 512-control workspace budget"
        : "Column-scaled data-row QR exceeded its 50000000 scalar-projection-operation budget",
    );
  else if (dataRowRank !== unknowns)
    diagnostics.push(
      `Numerical column-scaled data-row rank ${dataRowRank} is below ${unknowns} unknown controls`,
    );
  const rankTolerance: number =
    Number.EPSILON *
    Math.max(1, unknowns, input.observations.length + physicalJetRows);
  let observationRank: number | null = unknowns === 0 ? 0 : null,
    gramPivotRatio: number | null = unknowns === 0 ? 1 : null;
  if (unknowns > 0 && unknowns <= 512) {
    const residual: Float64Array = diagonal.slice(),
      factors: Float64Array[] = Array.from(
        { length: unknowns },
        (): Float64Array => new Float64Array(unknowns),
      ),
      selected: Uint8Array = new Uint8Array(unknowns);
    let largest: number = -Infinity;
    for (let i: number = 0; i < unknowns; i++)
      if (diagonal[i]! > largest) largest = diagonal[i]!;
    let smallest: number = largest;
    observationRank = 0;
    for (let column: number = 0; column < unknowns; column++) {
      let pivot: number = -1;
      for (let i: number = 0; i < unknowns; i++)
        if (selected[i] === 0 && (pivot < 0 || residual[i]! > residual[pivot]!))
          pivot = i;
      if (pivot < 0 || residual[pivot]! <= rankTolerance * largest) break;
      const value: number = residual[pivot]!;
      if (value < smallest) smallest = value;
      selected[pivot] = 1;
      observationRank++;
      const pivRow: Float64Array = factors[pivot]!;
      const diagFactor: number = Math.sqrt(value);
      pivRow[column] = diagFactor;
      for (let i: number = 0; i < unknowns; i++)
        if (selected[i] === 0) {
          let entry: number = hessian[i]!.get(pivot) ?? 0;
          const rowF: Float64Array = factors[i]!;
          for (let j: number = 0; j < column; j++)
            entry -= rowF[j]! * pivRow[j]!;
          const factor: number = entry / diagFactor;
          rowF[column] = factor;
          residual[i] = residual[i]! - factor * factor;
        }
    }
    gramPivotRatio =
      largest > 0 && observationRank > 0 ? smallest / largest : 0;
  }
  if (observationRank === null)
    diagnostics.push(
      "Observation rank diagnostic exceeds its 512-control dense workspace budget",
    );
  else if (observationRank !== unknowns)
    diagnostics.push(
      `Numerical observation rank ${observationRank} is below ${unknowns} unknown controls`,
    );

  return {
    success: true,
    value: {
      diagonal,
      hessian,
      rhs,
      maximumRowTerms,
      physicalJetRows,
      leastSquaresConstant,
      diagnostics,
      unseen,
      dataRowRank,
      dataQrDiagonalRatio,
      rankTolerance,
      observationRank,
      gramPivotRatio,
    },
  };
}
