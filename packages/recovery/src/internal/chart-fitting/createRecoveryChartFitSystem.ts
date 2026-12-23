import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { createRecoveryColumnRank } from "../sparse-rank/createRecoveryColumnRank";
import type { IRecoveryColumnRank } from "../sparse-rank/IRecoveryColumnRank";
import { streamRecoveryChartFitRows } from "./streamRecoveryChartFitRows";

/**
 * Assemble weighted sparse normal equations from admitted chart
 * correspondence rows. Include optional signed physical-gradient observations
 * in the same declared units. Measure the rank from the rows themselves, for
 * any number of controls, and name the controls that the observations leave
 * open. Refuse unrepresentable rows at their source.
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
  // Row terms: by slot while assembling, one after the other for the rank.
  const termCapacity: number = Math.max(unknowns, 16 * reduced.maximumTerms);
  const termVals: Float64Array = new Float64Array(termCapacity);
  const termMark: Uint8Array = new Uint8Array(unknowns);
  const termIds: Int32Array = new Int32Array(termCapacity);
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
  // The rows are factored instead of H = A^T W A, which squares the condition.
  const cliques: Set<number>[] = input.patches.map(
    (patch: IAutoMovieRecoveryChartFit.IInput["patches"][number]): Set<number> => {
      const clique: Set<number> = new Set();
      for (const id of patch.controlIds)
        for (const term of reduced.expressions[id]!.terms) clique.add(slots[term.id]!);
      return clique;
    },
  );
  const rounding: number =
    Number.EPSILON *
    Math.max(1, unknowns, input.observations.length + physicalJetRows);
  const reader: ReturnType<typeof createRecoveryColumnRank> = createRecoveryColumnRank(
    diagonal.map(Math.sqrt), cliques, rounding,
  );
  for (let index: number = 0; index < input.observations.length; index++) {
    const sample = input.observations[index]!;
    const controlIds = input.patches[sample.patch]!.controlIds;
    const weight: number = Math.sqrt(sample.weight / totalWeight);
    for (const result of streamRecoveryChartFitRows(
      sample,
      `$input.observations[${index}]`,
    )) {
      if (!result.success) return result;
      const row: NonNullable<typeof result.value> = result.value;
      let termCount: number = 0;
      for (let at: number = 0; at < 16; at++)
        for (const term of reduced.expressions[controlIds[at]!]!.terms) {
          termIds[termCount] = slots[term.id]!;
          termVals[termCount++] = weight * row.coefficients[at]! * term.weight;
        }
      reader.add(termIds, termVals, termCount);
    }
  }
  // The solver works on H, whose condition is the square of the measured one:
  // it resolves a direction only when the square stays above the rounding.
  const rankTolerance: number = Math.sqrt(rounding);
  const measured: IRecoveryColumnRank = reader.measure(rankTolerance);
  const observationRank: number = unknowns - measured.weak.length;
  const dataRowRank: number =
    unknowns - measured.weak.filter((ratio: number): boolean => ratio <= rounding).length;
  if (observationRank !== unknowns)
    diagnostics.push(
      `Numerical observation rank ${observationRank} is below ${unknowns} unknown controls; ${measured.unresolved.length} controls take part in the open directions`,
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
      rankTolerance,
      observationRank,
      conditionRatio: measured.ratio,
      unresolvedControls: measured.unresolved.map((slot: number): number => reduced.independent[slot]!),
    },
  };
}
