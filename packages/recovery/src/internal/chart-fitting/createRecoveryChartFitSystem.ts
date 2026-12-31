import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoveryColumnRank } from "../sparse-rank/IRecoveryColumnRank";
import { createRecoveryColumnRank } from "../sparse-rank/createRecoveryColumnRank";
import type { IRecoveryChartLeafBlock } from "./IRecoveryChartLeafBlock";
import { createRecoveryChartLeafBlock } from "./createRecoveryChartLeafBlock";
import { listRecoveryChartSampleValues } from "./listRecoveryChartSampleValues";

/**
 * Assemble weighted sparse normal equations from admitted chart
 * correspondence rows. Include optional signed physical-gradient observations
 * in the same declared units. Measure the rank from the rows themselves, for
 * any number of controls, and name the controls that the observations leave
 * open. Refuse unrepresentable rows at their source.
 *
 * The coupling of two controls is read from the normal block of each patch, and
 * each control's own entry from the rows. A caller that assembles again can keep
 * the rows and blocks by patch name; a patch is laid again only when one of its
 * observations changed.
 */
export function createRecoveryChartFitSystem(
  input: IAutoMovieRecoveryChartFit.IInput,
  prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
  retained?: Map<string, IRecoveryChartLeafBlock>,
): IAutoMovieResult<IAutoMovieRecoveryChartFitSystem.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  const {
    lower,
    upper,
    origin,
    scale,
    slots,
    reduced,
    unknowns,
    normalizedConstants,
    totalWeight,
  }: IAutoMovieRecoveryChartFitPrepare.IResult = prepared;
  const diagonal: Float64Array = new Float64Array(unknowns);
  const rhs: Float64Array = new Float64Array(3 * unknowns);

  // Build patch cliques once so both the upper-triangular CSR Gram table and
  // the single-pass sparse QR rank reader share the exact sparsity pattern.
  const cliques: number[][] = input.patches.map(
    (
      patch: IAutoMovieRecoveryChartFit.IInput["patches"][number],
    ): number[] => {
      const seen: Set<number> = new Set();
      for (const id of patch.controlIds)
        for (const term of reduced.expressions[id]!.terms)
          seen.add(slots[term.id]!);
      return [...seen].sort((a: number, b: number): number => a - b);
    },
  );

  // Pre-index upper-triangular CSR storage (`row <= col`) from patch cliques
  // so observation accumulation performs zero Map lookups or allocations, and
  // track first-encounter column order per row for exact Map traversal parity.
  const upperAdj: Set<number>[] = Array.from(
    { length: unknowns },
    (): Set<number> => new Set(),
  );
  const fullDegree: Int32Array = new Int32Array(unknowns);
  for (let c: number = 0; c < cliques.length; c++) {
    const clique: number[] = cliques[c]!;
    const len: number = clique.length;
    for (let i: number = 0; i < len; i++) {
      const row: number = clique[i]!;
      const neighbors: Set<number> = upperAdj[row]!;
      for (let j: number = i; j < len; j++) {
        const col: number = clique[j]!;
        if (!neighbors.has(col)) {
          neighbors.add(col);
          fullDegree[row] = fullDegree[row]! + 1;
          if (col !== row) fullDegree[col] = fullDegree[col]! + 1;
        }
      }
    }
  }
  const csrPtr: Int32Array = new Int32Array(unknowns + 1);
  const orderPtr: Int32Array = new Int32Array(unknowns + 1);
  let totalUpper: number = 0;
  let totalFull: number = 0;
  for (let i: number = 0; i < unknowns; i++) {
    csrPtr[i] = totalUpper;
    totalUpper += upperAdj[i]!.size;
    orderPtr[i] = totalFull;
    totalFull += fullDegree[i]!;
  }
  csrPtr[unknowns] = totalUpper;
  orderPtr[unknowns] = totalFull;
  const csrCols: Int32Array = new Int32Array(totalUpper);
  const csrVals: Float64Array = new Float64Array(totalUpper);
  const csrTouched: Uint8Array = new Uint8Array(totalUpper);
  const rowOrder: Int32Array = new Int32Array(totalFull);
  const rowOrderLen: Int32Array = new Int32Array(unknowns);
  for (let i: number = 0; i < unknowns; i++) {
    const sorted: number[] = [...upperAdj[i]!].sort(
      (a: number, b: number): number => a - b,
    );
    const start: number = csrPtr[i]!;
    for (let k: number = 0; k < sorted.length; k++)
      csrCols[start + k] = sorted[k]!;
  }

  function findUpperSlot(lo: number, hi: number): number {
    let left: number = csrPtr[lo]!;
    let right: number = csrPtr[lo + 1]! - 1;
    while (left <= right) {
      const mid: number = (left + right) >>> 1;
      const col: number = csrCols[mid]!;
      if (col === hi) return mid;
      if (col < hi) left = mid + 1;
      else right = mid - 1;
    }
    return left;
  }

  // Defer column scaling inside the sparse QR reader so normal-equation
  // assembly and orthogonal rank measurement run in one fused pass.
  const reader: ReturnType<typeof createRecoveryColumnRank> =
    createRecoveryColumnRank(unknowns, cliques, 0);

  // Row terms: by slot while assembling, packed into `qrVals` for the rank.
  const termVals: Float64Array = new Float64Array(unknowns);
  const termMark: Uint8Array = new Uint8Array(unknowns);
  const termIds: Int32Array = new Int32Array(unknowns);
  const qrVals: Float64Array = new Float64Array(unknowns);
  const origin0: number = origin[0]!;
  const origin1: number = origin[1]!;
  const origin2: number = origin[2]!;
  let maximumRowTerms: number = 0,
    physicalJetRows: number = 0,
    leastSquaresConstant: number = 0;

  // Admit the observations in their order and hand each to its patch.
  const members: number[][] = input.patches.map((): number[] => []);
  let refused: { at: number; refusal: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> } | undefined;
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
    ) {
      refused = {
        at: index,
        refusal: refuseRecoveryAdmission(
          `$input.observations[${index}]`, sample,
          "A positive-weight chart-local correspondence inside the prepared enclosure.",
          "Chart-local point correspondences are required",
          "Supply the original observation for this prepared fit.",
        ),
      };
      break;
    }
    if (sample.weight / totalWeight <= 0) {
      refused = {
        at: index,
        refusal: refuseRecoveryAdmission(
          `$input.observations[${index}].weight`,
          sample.weight,
          "A positive representable normalized observation weight.",
          "An observation weight cannot be represented after normalization",
          "Adjust the observation weights to a common representable scale.",
        ),
      };
      break;
    }
    members[sample.patch]!.push(index);
  }

  // A row that cannot be laid before the first refused observation is told instead.
  const blocks: (IRecoveryChartLeafBlock | undefined)[] = [];
  const live: Set<string> = new Set();
  let failed: typeof refused = refused;
  for (const [patch, own] of members.entries()) {
    if (own.length === 0) continue;
    const name: string | undefined = input.patches[patch]!.id;
    if (name !== undefined) live.add(name);
    const known: IRecoveryChartLeafBlock | undefined = name === undefined ? undefined : retained?.get(name);
    if (known) {
      const values: Float64Array = listRecoveryChartSampleValues(input.observations, own);
      if (
        values.length === known.values.length &&
        values.every((value: number, i: number): boolean => Object.is(value, known.values[i]))
      ) {
        blocks[patch] = known;
        continue;
      }
    }
    const made: ReturnType<typeof createRecoveryChartLeafBlock> = createRecoveryChartLeafBlock(input.observations, own);
    if (!made.success) {
      if (!failed || made.at < failed.at) failed = made;
      continue;
    }
    blocks[patch] = made.block;
    if (!refused && name !== undefined) retained?.set(name, made.block);
  }
  if (failed) return failed.refusal;
  // What a patch that is divided or gone has left is not kept.
  if (retained)
    for (const name of retained.keys()) if (!live.has(name)) retained.delete(name);

  /** How many observations of each patch are read, and whether its couplings are listed. */
  const cursor: Int32Array = new Int32Array(input.patches.length);
  for (let index: number = 0; index < input.observations.length; index++) {
    const sample = input.observations[index]!;
    const weight: number = sample.weight / totalWeight;
    const sqrtWeight: number = Math.sqrt(weight);
    const controlIds = input.patches[sample.patch]!.controlIds;
    const block: IRecoveryChartLeafBlock = blocks[sample.patch]!;
    const place: number = cursor[sample.patch]!;
    cursor[sample.patch] = place + 1;
    for (let line: number = block.starts[place]!; line < block.starts[place + 1]!; line++) {
      // The position row comes first, then those of the physical gradient.
      if (line > block.starts[place]!) physicalJetRows++;
      const base: number = 20 * line;
      const mass: number = block.rows[base + 19]!;
      let t0: number = (block.rows[base + 16]! - origin0 * mass) / scale;
      let t1: number = (block.rows[base + 17]! - origin1 * mass) / scale;
      let t2: number = (block.rows[base + 18]! - origin2 * mass) / scale;
      let termCount: number = 0;
      for (let at: number = 0; at < 16; at++) {
        const id: number = controlIds[at]!,
          value: number = block.rows[base + at]!;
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
      if (termCount > maximumRowTerms) maximumRowTerms = termCount;
      leastSquaresConstant += 0.5 * weight * (t0 * t0 + t1 * t1 + t2 * t2);
      for (let i: number = 0; i < termCount; i++) {
        const id: number = termIds[i]!;
        const value: number = termVals[id]!;
        qrVals[i] = sqrtWeight * value;
        const wv: number = weight * value;
        const rOff: number = 3 * id;
        rhs[rOff] = rhs[rOff]! + wv * t0;
        rhs[rOff + 1] = rhs[rOff + 1]! + wv * t1;
        rhs[rOff + 2] = rhs[rOff + 2]! + wv * t2;
        // A control that no row moves keeps an entry of exactly zero.
        const own: number = findUpperSlot(id, id);
        csrVals[own] = csrVals[own]! + wv * value;
      }
      // Every row of a patch couples the same controls, so its first row lists them.
      // Encounter order of `termIds` fixes the order of each row of the Hessian.
      if (place === 0 && line === block.starts[0])
        for (let i: number = 0; i < termCount; i++) {
          const id: number = termIds[i]!;
          for (let j: number = i; j < termCount; j++) {
            const other: number = termIds[j]!;
            const lo: number = id <= other ? id : other;
            const hi: number = id <= other ? other : id;
            const pos: number = findUpperSlot(lo, hi);
            if (csrTouched[pos] !== 0) continue;
            csrTouched[pos] = 1;
            const idLen: number = rowOrderLen[id]!;
            rowOrder[orderPtr[id]! + idLen] = other;
            rowOrderLen[id] = idLen + 1;
            if (other !== id) {
              const otherLen: number = rowOrderLen[other]!;
              rowOrder[orderPtr[other]! + otherLen] = id;
              rowOrderLen[other] = otherLen + 1;
            }
          }
        }
      reader.add(termIds, qrVals, termCount);
      for (let i: number = 0; i < termCount; i++) termMark[termIds[i]!] = 0;
    }
  }

  // Couplings are added patch by patch from the normal blocks, always in the
  // order of the patches, so a kept block and a new one give the same sums.
  const localOf: Int32Array = new Int32Array(unknowns);
  for (const [patch, block] of blocks.entries()) {
    if (!block) continue;
    const clique: number[] = cliques[patch]!;
    const size: number = clique.length;
    for (let i: number = 0; i < size; i++) localOf[clique[i]!] = i;
    const coupled: Float64Array = new Float64Array(size * size);
    const controlIds = input.patches[patch]!.controlIds;
    for (let a: number = 0; a < 16; a++)
      for (const first of reduced.expressions[controlIds[a]!]!.terms) {
        const row: number = size * localOf[slots[first.id]!]!;
        for (let b: number = 0; b < 16; b++) {
          const value: number = first.weight * block.gram[16 * a + b]!;
          for (const second of reduced.expressions[controlIds[b]!]!.terms) {
            const at: number = row + localOf[slots[second.id]!]!;
            coupled[at] = coupled[at]! + value * second.weight;
          }
        }
      }
    // The columns of a patch ascend.
    for (let i: number = 0; i < size; i++)
      for (let j: number = i + 1; j < size; j++) {
        const pos: number = findUpperSlot(clique[i]!, clique[j]!);
        csrVals[pos] = csrVals[pos]! + coupled[size * i + j]! / totalWeight;
      }
  }

  // Materialize the symmetric Map rows in exact first-encounter order and read
  // the diagonal once from CSR storage.
  const hessian: Map<number, number>[] = Array.from(
    { length: unknowns },
    (): Map<number, number> => new Map(),
  );
  for (let i: number = 0; i < unknowns; i++) {
    const start: number = orderPtr[i]!;
    const end: number = start + rowOrderLen[i]!;
    const hRow: Map<number, number> = hessian[i]!;
    for (let k: number = start; k < end; k++) {
      const col: number = rowOrder[k]!;
      const lo: number = i <= col ? i : col;
      const hi: number = i <= col ? col : i;
      const val: number = csrVals[findUpperSlot(lo, hi)]!;
      hRow.set(col, val);
      if (col === i) diagonal[i] = val;
    }
  }
  const diagnostics: string[] = [
    "Numerical normal-equation rank is not an exact rank or continuous source-distance certificate; chart injectivity remains separate.",
  ];
  let unseen: number = 0;
  const lengths: Float64Array = new Float64Array(unknowns);
  for (let i: number = 0; i < unknowns; i++) {
    const d: number = diagonal[i]!;
    if (d === 0) unseen++;
    else lengths[i] = Math.sqrt(d);
  }
  if (unseen)
    diagnostics.push(
      `${unseen} unknown controls have no nonzero observation basis support`,
    );
  const rounding: number =
    Number.EPSILON *
    Math.max(1, unknowns, input.observations.length + physicalJetRows);
  // The solver works on H, whose condition is the square of the measured one:
  // it resolves a direction only when the square stays above the rounding.
  const rankTolerance: number = Math.sqrt(rounding);
  const measured: IRecoveryColumnRank = reader.measure(
    rankTolerance,
    lengths,
    rounding,
  );
  const observationRank: number = unknowns - measured.weak.length;
  const dataRowRank: number =
    unknowns -
      measured.weak.filter((ratio: number): boolean => ratio <= rounding).length;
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
      unresolvedControls: measured.unresolved.map(
        (slot: number): number => reduced.independent[slot]!,
      ),
    },
  };
}
