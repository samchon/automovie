import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticPreparationPrepared } from "./IHumanQuadraticPreparationPrepared";

/**
 * Validate all original entries and compare copied dependencies in one scan.
 *
 * `problem`'s storage, padding and explicit zeros included, stays unchanged
 * through this synchronous call; consecutive rows may share readonly index
 * arrays. `prepared` is the copied candidate the owning preparation located.
 * Returns the nonzero count, complete numeric equality and the exact
 * curvature, linear, row and topology groups for independent raw-data reuse.
 * Refuses mismatched dimensions or row storage, an empty interval, a negative
 * weight, an index outside the variables, band violations and Int32 overflow.
 */
export function admitHumanQuadraticProgram(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  prepared: IHumanQuadraticPreparationPrepared | undefined,
): IHumanQuadraticAdmissionResult {
  const {
    n,
    band,
    p,
    q,
    rows,
  }: IAutoMovieMotionHumanQuadraticProgram.IProblem = problem;
  const m: number = rows.length;
  if (n < 0 || band < 0 || p.length !== n || q.length !== n || m > MAX_CSR)
    throw new RangeError("Malformed quadratic dimensions");
  if (prepared === undefined) {
    for (let i: number = 0; i < n; ++i) {
      const minLen: number = band + 1 < n - i ? band + 1 : n - i;
      if (p[i]!.length < minLen)
        throw new RangeError(`Malformed quadratic curvature row ${i}`);
    }
    let entries: number = 0;
    let prevIndices: readonly number[] | undefined;
    for (let r: number = 0; r < m; ++r) {
      const row: IAutoMovieMotionHumanQuadraticProgram.IRow = rows[r]!;
      const indices: readonly number[] = row.index;
      const coefficients: readonly number[] = row.coef;
      const rowLen: number = indices.length;
      if (
        rowLen !== coefficients.length ||
        row.l === Infinity ||
        row.u === -Infinity ||
        row.l > row.u ||
        (row.weight !== undefined && row.weight < 0)
      )
        throw new RangeError(`Malformed quadratic row ${r}`);
      if (indices === prevIndices) {
        for (let a: number = 0; a < rowLen; ++a)
          if (coefficients[a] !== 0) ++entries;
      } else {
        let first: number = Infinity;
        let last: number = -Infinity;
        for (let a: number = 0; a < rowLen; ++a) {
          const index: number = indices[a]!;
          if (index < 0 || index >= n || index > MAX_CSR)
            throw new RangeError(`Malformed quadratic row ${r} entry ${a}`);
          if (index < first) first = index;
          if (index > last) last = index;
          if (coefficients[a] !== 0) ++entries;
        }
        // Preserve the original band contract even when a distant entry is zero.
        if (last - first > band)
          throw new RangeError(
            `Quadratic row ${r} couples variables beyond the band`,
          );
        prevIndices = indices;
      }
    }
    if (entries > MAX_CSR)
      throw new RangeError("Quadratic rows exceed Int32 storage");
    return {
      entries,
      same: false,
      curvature: false,
      linear: false,
      rows: false,
      topology: false,
    };
  }
  const core = prepared.core;
  const dimensions: boolean = core.n === n;
  let curvature: boolean = dimensions && core.band === band;
  let linear: boolean = dimensions;
  let topology: boolean = dimensions && core.m === m;
  let matchingRows: boolean = topology;
  const prevP: Float64Array[] = prepared.p;
  const prevQ: Float64Array = prepared.q;
  for (let i: number = 0; i < n; ++i) {
    const row: Float64Array = p[i]!;
    const minLen: number = band + 1 < n - i ? band + 1 : n - i;
    if (row.length < minLen)
      throw new RangeError(`Malformed quadratic curvature row ${i}`);
    if (linear && !Object.is(q[i]!, prevQ[i])) linear = false;
    if (curvature) {
      const previous: Float64Array | undefined = prevP[i];
      if (previous === undefined || row.length !== previous.length)
        curvature = false;
      else {
        for (let j: number = 0; j < row.length; ++j) {
          if (!Object.is(row[j]!, previous[j])) {
            curvature = false;
            break;
          }
        }
      }
    }
  }
  const prevStart: Int32Array = core.start;
  const prevCols: Int32Array = core.cols;
  const prevVals: Float64Array = prepared.vals;
  let entries: number = 0;
  let prevIndices: readonly number[] | undefined;
  for (let r: number = 0; r < m; ++r) {
    const row: IAutoMovieMotionHumanQuadraticProgram.IRow = rows[r]!;
    const indices: readonly number[] = row.index;
    const coefficients: readonly number[] = row.coef;
    const rowLen: number = indices.length;
    if (
      rowLen !== coefficients.length ||
      row.l === Infinity ||
      row.u === -Infinity ||
      row.l > row.u ||
      (row.weight !== undefined && row.weight < 0)
    )
      throw new RangeError(`Malformed quadratic row ${r}`);

    // Consecutive rows may share one readonly variable domain. Its data and
    // n/band stay fixed for this call; no borrowed fact survives the return.
    const sharedIndices: boolean = indices === prevIndices;
    let first: number = Infinity;
    let last: number = -Infinity;
    let at: number = topology ? prevStart[r]! : 0;
    const end: number = topology ? prevStart[r + 1]! : 0;
    for (let a: number = 0; a < rowLen; ++a) {
      const index: number = indices[a]!;
      const coef: number = coefficients[a]!;
      const nonzero: boolean = coef !== 0;
      const knownIndex: boolean =
        nonzero && topology && at < end && index === prevCols[at];
      if (
        !sharedIndices &&
        !knownIndex &&
        (index < 0 || index >= n || index > MAX_CSR)
      )
        throw new RangeError(`Malformed quadratic row ${r} entry ${a}`);
      if (!sharedIndices) {
        if (index < first) first = index;
        if (index > last) last = index;
      }
      if (nonzero) {
        ++entries;
        if (topology) {
          if (!knownIndex) {
            topology = false;
            matchingRows = false;
          } else if (matchingRows && !Object.is(coef, prevVals[at]))
            matchingRows = false;
          ++at;
        }
      }
    }
    if (topology && at !== end) {
      topology = false;
      matchingRows = false;
    }

    // Preserve the original band contract even when a distant entry is zero.
    if (!sharedIndices) {
      if (last - first > band)
        throw new RangeError(
          `Quadratic row ${r} couples variables beyond the band`,
        );
      prevIndices = indices;
    }
  }
  if (entries > MAX_CSR)
    throw new RangeError("Quadratic rows exceed Int32 storage");
  return {
    entries,
    same: curvature && linear && matchingRows,
    curvature,
    linear,
    rows: matchingRows,
    topology,
  };
}

interface IHumanQuadraticAdmissionResult {
  entries: number;
  same: boolean;
  curvature: boolean;
  linear: boolean;
  rows: boolean;
  topology: boolean;
}

/**
 * Maximum entry count and column index representable by the signed Int32 CSR
 * arrays.
 */
const MAX_CSR: number = 0x7fffffff;
