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
 * @param lengths The length of each column of `A`; 0 for a column without an
 *   entry, which is an unresolved direction of its own.
 * @param cliques Sets of columns, one of which contains every row.
 * @param rounding The size, relative to a column, at or below which an entry is
 *   only the rounding of the rows.
 * @see https://doi.org/10.1016/0024-3795(80)90159-7
 * @see https://doi.org/10.1137/0903014
 */
export function createRecoveryColumnRank(
  lengths: Float64Array,
  cliques: Iterable<Iterable<number>>,
  rounding: number,
): IRecoveryColumnRankReader {
  const count: number = lengths.length;
  const { columns, positions, patterns }: IRecoveryColumnElimination = orderRecoveryColumns(
    count,
    cliques,
  );
  // Each row of R holds its pivot first and then the values of its pattern.
  const rows: (Float64Array | null)[] = new Array<Float64Array | null>(count).fill(
    null,
  );
  const work: Float64Array = new Float64Array(count);

  /** Rotate one row of the matrix into the triangle. */
  function add(
    ids: ArrayLike<number>,
    values: ArrayLike<number>,
    terms: number,
  ): void {
    let first: number = count;
    for (let i: number = 0; i < terms; i++) {
      const column: number = ids[i]!;
      if (values[i] === 0) continue;
      const position: number = positions[column]!;
      work[position] = work[position]! + values[i]! / lengths[column]!;
      if (position < first) first = position;
    }
    for (
      let at: number = first;
      at < count;
      at = patterns[at]!.length ? patterns[at]![0]! : count
    ) {
      const lead: number = work[at]!;
      if (lead === 0) continue;
      const pattern: Int32Array = patterns[at]!;
      work[at] = 0;
      const row: Float64Array | null = rows[at]!;
      if (row === null) {
        if (Math.abs(lead) <= rounding) continue;
        const next: Float64Array = new Float64Array(pattern.length + 1);
        next[0] = lead;
        for (let k: number = 0; k < pattern.length; k++) {
          next[k + 1] = work[pattern[k]!]!;
          work[pattern[k]!] = 0;
        }
        rows[at] = next;
        return;
      }
      const length: number = Math.hypot(row[0]!, lead);
      const cosine: number = row[0]! / length,
        sine: number = lead / length;
      row[0] = length;
      for (let k: number = 0; k < pattern.length; k++) {
        const p: number = pattern[k]!,
          upper: number = row[k + 1]!,
          lower: number = work[p]!;
        row[k + 1] = cosine * upper + sine * lower;
        work[p] = cosine * lower - sine * upper;
      }
    }
  }

  /** Solve `R x = b` in place; a position without a pivot keeps its value. */
  function solveUpper(x: Float64Array): void {
    for (let at: number = count - 1; at >= 0; at--) {
      const row: Float64Array | null = rows[at]!;
      if (row === null) continue;
      const pattern: Int32Array = patterns[at]!;
      let value: number = x[at]!;
      for (let k: number = 0; k < pattern.length; k++)
        value -= row[k +
        1]! * x[pattern[k]!]!;
      x[at] = value / row[0]!;
    }
  }

  /** Solve `R^T y = b` in place. */
  function solveLower(y: Float64Array): void {
    for (let at: number = 0; at < count; at++) {
      const row: Float64Array = rows[at]!,
        pattern: Int32Array = patterns[at]!;
      const value: number = y[at]! / row[0]!;
      y[at] = value;
      for (let k: number = 0; k < pattern.length; k++)
        y[pattern[k]!] = y[pattern[k]!]! - row[k + 1]! * value;
    }
  }

  /** `R^T R x` in place. */
  function multiply(x: Float64Array): void {
    const y: Float64Array = new Float64Array(count);
    for (let at: number = 0; at < count; at++) {
      const row: Float64Array = rows[at]!,
        pattern: Int32Array = patterns[at]!;
      let value: number = row[0]! * x[at]!;
      for (let k: number = 0; k < pattern.length; k++)
        value += row[k +
        1]! * x[pattern[k]!]!;
      y[at] = y[at]! + row[0]! * value;
      for (let k: number = 0; k < pattern.length; k++)
        y[pattern[k]!] = y[pattern[k]!]! + row[k + 1]! * value;
    }
    x.set(y);
  }

  /** The columns with a share in one unresolved direction. */
  function name(direction: Float64Array): number[] {
    let largest: number = 0;
    for (const value of direction) largest = Math.max(largest, Math.abs(value));
    // Half of the digits separates a share from the rounding of the solution.
    const least: number = Math.sqrt(Number.EPSILON) * largest;
    const found: number[] = [];
    direction.forEach((value: number, at: number): void => {
      if (Math.abs(value) > least) found.push(columns[at]!);
    });
    return found.sort((a: number, b: number): number => a - b);
  }

  /**
   * List the directions whose singular value, relative to the largest one, is at
   * or below the tolerance, from all rows added so far. No row can follow.
   */
  function measure(tolerance: number): IRecoveryColumnRank {
    const unresolved: Set<number> = new Set();
    const weak: number[] = [];
    if (count === 0) return { weak, ratio: 1, unresolved: [] };
    const direction: Float64Array = new Float64Array(count);
    let phase: number = 0;
    for (let at: number = 0; at < count; at++)
      if (rows[at] === null) {
        // One general combination of all directions without a pivot meets every
        // column that takes part in any of them.
        phase = (phase + GOLDEN) % 1;
        direction[at] = 1 + phase;
        weak.push(0);
        // A unit row holds this column while the other directions are measured.
        rows[at] = new Float64Array(patterns[at]!.length + 1);
        rows[at]![0] = 1;
      }
    if (weak.length > 0) {
      solveUpper(direction);
      for (const column of name(direction)) unresolved.add(column);
    }
    direction.fill(1);
    const largest: number = Math.sqrt(iterate(direction, multiply));
    const found: Float64Array[] = [];
    let ratio: number = weak.length > 0 ? 0 : 1;
    while (weak.length < count) {
      // Alternating signs grow in the solution where equal ones could cancel.
      for (let at: number = 0; at < count; at++)
        direction[at] = (at % 2 === 0 ? 1 : -1) * (1 +
        at / count);
      const inverse: number = iterate(direction, (x: Float64Array): void => {
        removeRecoveryDirections(x, found);
        solveLower(x);
        solveUpper(x);
        removeRecoveryDirections(x, found);
      });
      const next: number = 1 / Math.sqrt(inverse) / largest;
      if (weak.length === 0) ratio = next;
      if (!(next <= tolerance)) break;
      weak.push(next);
      for (const column of name(direction)) unresolved.add(column);
      const length: number = Math.sqrt(
        direction.reduce(
          (sum: number, value: number): number => sum + value * value,
          0,
        ),
      );
      found.push(direction.map((value: number): number => value / length));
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
function iterate(x: Float64Array, map: (x: Float64Array) => void): number {
  let value: number = 0;
  for (;;) {
    let length: number = 0;
    for (const entry of x) length = Math.max(length, Math.abs(entry));
    let square: number = 0;
    for (const entry of x) square += (entry / length) ** 2;
    const scale: number = 1 / length / Math.sqrt(square);
    for (let i: number = 0; i < x.length; i++) x[i] = x[i]! * scale;
    const before: Float64Array = x.slice();
    map(x);
    let next: number = 0;
    for (let i: number = 0; i < x.length; i++) next += before[i]! * x[i]!;
    if (!(next > value * 1.01)) return Math.max(next, value);
    value = next;
  }
}

/** Take the parts along perpendicular unit directions out of `x`. */
function removeRecoveryDirections(
  x: Float64Array,
  directions: readonly Float64Array[],
): void {
  for (const unit of directions) {
    let share: number = 0;
    for (let i: number = 0; i < x.length; i++) share += unit[i]! * x[i]!;
    for (let i: number = 0; i < x.length; i++) x[i] = x[i]! - share * unit[i]!;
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
  measure: (tolerance: number) => IRecoveryColumnRank;
}
