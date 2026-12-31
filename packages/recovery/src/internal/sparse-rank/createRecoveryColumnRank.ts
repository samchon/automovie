import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryColumnElimination } from "./IRecoveryColumnElimination";
import type { IRecoveryColumnRank } from "./IRecoveryColumnRank";
import { orderRecoveryColumns } from "./orderRecoveryColumns";

/**
 * Measure the column rank of a sparse matrix that is read row by row.
 *
 * The rows are rotated one after the other into the triangular factor `R` of
 * `A S = Q R`, where `S` gives every column unit length. `R` has the singular
 * values of `A S` itself, so the condition is not squared as in `A^T A`. A
 * column whose pivot stays at or below the rounding has no pivot and its
 * remainder goes on into the later columns, as in Heath's method. The smallest
 * singular values are then estimated one after the other by inverse iteration,
 * because small pivots alone can miss an unresolved direction.
 *
 * When `lengths` is a column count, rows are accumulated unscaled and the
 * column lengths and rounding are applied once in `measure()`, enabling
 * single-pass assembly without changing the orthogonal equivalence
 * `A S = Q (R S)`.
 *
 * @param lengths The length of each column of `A`; 0 for a column without an
 *   entry, which is an unresolved direction of its own. Pass a column count to
 *   supply the column lengths to `measure()` after streaming all rows.
 * @param cliques Sets of columns, one of which contains every row.
 * @param rounding The size, relative to a column, at or below which an entry is
 *   only the rounding of the rows.
 * @see https://doi.org/10.1016/0024-3795(80)90159-7
 * @see https://doi.org/10.1137/0903014
 */
export function createRecoveryColumnRank(
  lengths: Float64Array | number,
  cliques: Iterable<Iterable<number>>,
  rounding: number,
): IRecoveryColumnRankReader {
  const presetLengths: Float64Array | null =
    typeof lengths === "number" ? null : lengths;
  const count: number = typeof lengths === "number" ? lengths : lengths.length;
  const { columns, positions, patterns }: IRecoveryColumnElimination =
    orderRecoveryColumns(count, cliques);
  // Store all rows of R contiguously in one flat typed slab: pivot at rowStarts[at],
  // followed by the values of patterns[at].
  const rowStarts: Int32Array = new Int32Array(count);
  let totalEntries: number = 0;
  for (let at: number = 0; at < count; at++) {
    rowStarts[at] = totalEntries;
    totalEntries += patterns[at]!.length + 1;
  }
  const rValues: Float64Array = new Float64Array(totalEntries);
  const hasRow: Uint8Array = new Uint8Array(count);
  const work: Float64Array = new Float64Array(count);
  const scratchY: Float64Array = new Float64Array(count);
  const scratchBefore: Float64Array = new Float64Array(count);
  const dropOnAdd: number = presetLengths !== null ? rounding : 0;

  /** Rotate `work` starting at `first` into the upper triangle `R`. */
  function rotateWork(first: number, drop: number): void {
    for (
      let at: number = first;
      at < count;
      at = patterns[at]!.length ? patterns[at]![0]! : count
    ) {
      const lead: number = work[at]!;
      if (lead === 0) continue;
      const pattern: Int32Array = patterns[at]!;
      const pLen: number = pattern.length;
      work[at] = 0;
      const start: number = rowStarts[at]!;
      if (hasRow[at] === 0) {
        if (Math.abs(lead) <= drop) continue;
        rValues[start] = lead;
        for (let k: number = 0; k < pLen; k++) {
          const p: number = pattern[k]!;
          rValues[start + 1 + k] = work[p]!;
          work[p] = 0;
        }
        hasRow[at] = 1;
        return;
      }
      // Overflow-safe Givens rotation using exact IEEE-754 Math.sqrt.
      const r0: number = rValues[start]!;
      const ar: number = Math.abs(r0);
      const al: number = Math.abs(lead);
      let length: number;
      let cosine: number;
      let sine: number;
      if (ar >= al) {
        const t: number = lead / r0;
        const u: number = Math.sqrt(1 + t * t);
        length = ar * u;
        const sign: number = r0 < 0 ? -1 : 1;
        cosine = sign / u;
        sine = (sign * t) / u;
      } else {
        const t: number = r0 / lead;
        const u: number = Math.sqrt(1 + t * t);
        length = al * u;
        const sign: number = lead < 0 ? -1 : 1;
        sine = sign / u;
        cosine = (sign * t) / u;
      }
      rValues[start] = length;
      for (let k: number = 0; k < pLen; k++) {
        const p: number = pattern[k]!;
        const idx: number = start + 1 + k;
        const upper: number = rValues[idx]!;
        const lower: number = work[p]!;
        rValues[idx] = cosine * upper + sine * lower;
        work[p] = cosine * lower - sine * upper;
      }
    }
  }

  /** Rotate one row of the matrix into the triangle. */
  function add(
    ids: ArrayLike<number>,
    values: ArrayLike<number>,
    terms: number,
  ): void {
    let first: number = count;
    if (presetLengths !== null) {
      for (let i: number = 0; i < terms; i++) {
        const val: number = values[i]!;
        if (val === 0) continue;
        const column: number = ids[i]!;
        const position: number = positions[column]!;
        work[position] = work[position]! + val / presetLengths[column]!;
        if (position < first) first = position;
      }
    } else {
      for (let i: number = 0; i < terms; i++) {
        const val: number = values[i]!;
        if (val === 0) continue;
        const column: number = ids[i]!;
        const position: number = positions[column]!;
        work[position] = work[position]! + val;
        if (position < first) first = position;
      }
    }
    if (first < count) rotateWork(first, dropOnAdd);
  }

  /** Solve `R x = b` in place; a position without a pivot keeps its value. */
  function solveUpper(x: Float64Array): void {
    for (let at: number = count - 1; at >= 0; at--) {
      if (hasRow[at] === 0) continue;
      const start: number = rowStarts[at]!;
      const pattern: Int32Array = patterns[at]!;
      const pLen: number = pattern.length;
      let value: number = x[at]!;
      for (let k: number = 0; k < pLen; k++)
        value -= rValues[start + 1 + k]! * x[pattern[k]!]!;
      x[at] = value / rValues[start]!;
    }
  }

  /** Solve `R^T y = b` in place. */
  function solveLower(y: Float64Array): void {
    for (let at: number = 0; at < count; at++) {
      const start: number = rowStarts[at]!;
      const pattern: Int32Array = patterns[at]!;
      const pLen: number = pattern.length;
      const value: number = y[at]! / rValues[start]!;
      y[at] = value;
      for (let k: number = 0; k < pLen; k++) {
        const p: number = pattern[k]!;
        y[p] = y[p]! - rValues[start + 1 + k]! * value;
      }
    }
  }

  /** `R^T R x` in place. */
  function multiply(x: Float64Array): void {
    scratchY.fill(0);
    for (let at: number = 0; at < count; at++) {
      const start: number = rowStarts[at]!;
      const pattern: Int32Array = patterns[at]!;
      const pLen: number = pattern.length;
      const pivot: number = rValues[start]!;
      let value: number = pivot * x[at]!;
      for (let k: number = 0; k < pLen; k++)
        value += rValues[start + 1 + k]! * x[pattern[k]!]!;
      scratchY[at] = scratchY[at]! + pivot * value;
      for (let k: number = 0; k < pLen; k++) {
        const p: number = pattern[k]!;
        scratchY[p] = scratchY[p]! + rValues[start + 1 + k]! * value;
      }
    }
    x.set(scratchY);
  }

  /** The columns with a share in one unresolved direction. */
  function name(direction: Float64Array): number[] {
    let largest: number = 0;
    for (let i: number = 0; i < count; i++) {
      const a: number = Math.abs(direction[i]!);
      if (a > largest) largest = a;
    }
    // Half of the digits separates a share from the rounding of the solution.
    const least: number = Math.sqrt(Number.EPSILON) * largest;
    const found: number[] = [];
    for (let at: number = 0; at < count; at++)
      if (Math.abs(direction[at]!) > least) found.push(columns[at]!);
    return found.sort((a: number, b: number): number => a - b);
  }

  /**
   * List the directions whose singular value, relative to the largest one, is at
   * or below the tolerance, from all rows added so far. No row can follow.
   */
  function measure(
    tolerance: number,
    deferredLengths?: Float64Array,
    deferredRounding?: number,
  ): IRecoveryColumnRank {
    const unresolved: Set<number> = new Set();
    const weak: number[] = [];
    if (count === 0) return { weak, ratio: 1, unresolved: [] };
    if (presetLengths === null) {
      const finalLengths: Float64Array | undefined = deferredLengths;
      const finalRounding: number = deferredRounding ?? rounding;
      if (finalLengths === undefined)
        throw new Error("sparse-rank: deferred column lengths required");
      const invLengths: Float64Array = new Float64Array(count);
      for (let at: number = 0; at < count; at++) {
        const len: number = finalLengths[columns[at]!]!;
        invLengths[at] = len > 0 ? 1 / len : 0;
      }
      for (let at: number = 0; at < count; at++) {
        if (hasRow[at] === 0) continue;
        const start: number = rowStarts[at]!;
        const pattern: Int32Array = patterns[at]!;
        rValues[start] = rValues[start]! * invLengths[at]!;
        for (let k: number = 0; k < pattern.length; k++)
          rValues[start + 1 + k] =
            rValues[start + 1 + k]! * invLengths[pattern[k]!]!;
      }
      // Apply Heath's pivot drop after column scaling: rotate any dropped row's
      // trailing entries down into the remaining upper triangle.
      for (let at: number = 0; at < count; at++) {
        if (hasRow[at] === 0) continue;
        const start: number = rowStarts[at]!;
        if (Math.abs(rValues[start]!) > finalRounding) continue;
        const pattern: Int32Array = patterns[at]!;
        const pLen: number = pattern.length;
        hasRow[at] = 0;
        rValues[start] = 0;
        if (pLen > 0) {
          for (let k: number = 0; k < pLen; k++) {
            const p: number = pattern[k]!;
            work[p] = rValues[start + 1 + k]!;
            rValues[start + 1 + k] = 0;
          }
          rotateWork(pattern[0]!, finalRounding);
        }
      }
    }
    const direction: Float64Array = new Float64Array(count);
    let phase: number = 0;
    for (let at: number = 0; at < count; at++)
      if (hasRow[at] === 0) {
        // One general combination of all directions without a pivot meets every
        // column that takes part in any of them.
        phase = AutoMovieGeometryMath.addPositiveModulo(phase, GOLDEN, 1);
        direction[at] = 1 + phase;
        weak.push(0);
        // A unit row holds this column while the other directions are measured.
        const start: number = rowStarts[at]!;
        const pLen: number = patterns[at]!.length;
        rValues.fill(0, start, start + pLen + 1);
        rValues[start] = 1;
        hasRow[at] = 1;
      }
    if (weak.length > 0) {
      solveUpper(direction);
      for (const column of name(direction)) unresolved.add(column);
    }
    direction.fill(1);
    const largest: number = Math.sqrt(
      iterate(direction, multiply, scratchBefore),
    );
    const found: Float64Array[] = [];
    let ratio: number = weak.length > 0 ? 0 : 1;
    while (weak.length < count) {
      // Alternating signs grow in the solution where equal ones could cancel.
      for (let at: number = 0; at < count; at++)
        direction[at] = (at % 2 === 0 ? 1 : -1) * (1 + at / count);
      const inverse: number = iterate(
        direction,
        (x: Float64Array): void => {
          removeRecoveryDirections(x, found);
          solveLower(x);
          solveUpper(x);
          removeRecoveryDirections(x, found);
        },
        scratchBefore,
      );
      const next: number = 1 / Math.sqrt(inverse) / largest;
      if (weak.length === 0) ratio = next;
      // A solution that overflowed names no further direction.
      const dependent: boolean = next <= tolerance;
      if (!dependent) break;
      weak.push(next);
      for (const column of name(direction)) unresolved.add(column);
      let sumSq: number = 0;
      for (let i: number = 0; i < count; i++) {
        const v: number = direction[i]!;
        sumSq += v * v;
      }
      const invLen: number = 1 / Math.sqrt(sumSq);
      const unit: Float64Array = new Float64Array(count);
      for (let i: number = 0; i < count; i++) unit[i] = direction[i]! * invLen;
      found.push(unit);
    }
    return {
      weak,
      ratio,
      unresolved: [...unresolved].sort((a: number, b: number): number => a - b),
    };
  }

  return { add, measure };
}

/**
 * The largest eigenvalue of a symmetric map by power iteration, with its
 * direction left in `x`. The value grows in every step; the steps end when it
 * grows by less than one hundredth, since it is compared by magnitude only.
 */
function iterate(
  x: Float64Array,
  map: (x: Float64Array) => void,
  before: Float64Array,
): number {
  let value: number = 0;
  const n: number = x.length;
  for (;;) {
    let length: number = 0;
    for (let i: number = 0; i < n; i++) {
      const a: number = Math.abs(x[i]!);
      if (a > length) length = a;
    }
    let square: number = 0;
    const invMax: number = 1 / length;
    for (let i: number = 0; i < n; i++) {
      const scaled: number = x[i]! * invMax;
      square += scaled * scaled;
    }
    const scale: number = invMax / Math.sqrt(square);
    for (let i: number = 0; i < n; i++) {
      const v: number = x[i]! * scale;
      x[i] = v;
      before[i] = v;
    }
    map(x);
    let next: number = 0;
    for (let i: number = 0; i < n; i++) next += before[i]! * x[i]!;
    if (next > value * 1.01) value = next;
    else return Math.max(next, value);
  }
}

/** Take the parts along perpendicular unit directions out of `x`. */
function removeRecoveryDirections(
  x: Float64Array,
  directions: readonly Float64Array[],
): void {
  const n: number = x.length;
  for (let d: number = 0; d < directions.length; d++) {
    const unit: Float64Array = directions[d]!;
    let share: number = 0;
    for (let i: number = 0; i < n; i++) share += unit[i]! * x[i]!;
    for (let i: number = 0; i < n; i++) x[i] = x[i]! - share * unit[i]!;
  }
}

/** The fractional part of the golden ratio: its multiples never repeat. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

interface IRecoveryColumnRankReader {
  add: (
    ids: ArrayLike<number>,
    values: ArrayLike<number>,
    terms: number,
  ) => void;
  measure: (
    tolerance: number,
    deferredLengths?: Float64Array,
    deferredRounding?: number,
  ) => IRecoveryColumnRank;
}
