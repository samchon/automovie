import type { IEliminatedRows } from "./IEliminatedRows";

/**
 * Pivot below which a condition depends on those before it, as a share of its own
 * diagonal: half way in bits between rounding and a true pivot.
 */
const DEPENDS: number = 1 / 1_099_511_627_776;

/**
 * Solve linear conditions of which some may follow from others.
 *
 * The greatest pivot of what is left comes next, on rows and columns that are scaled to
 * a diagonal of 1. So what is left at the end is no more than rounding, and its right
 * side tells whether those conditions hold.
 *
 * @param matrix Row by row. It need not be symmetric.
 * @param rights Right sides, `count` numbers for each row.
 */
export function eliminateRows(
  matrix: Float64Array,
  rights: Float64Array,
  size: number,
  count: number,
  pivotedOut?: Uint8Array,
): IEliminatedRows {
  const scale: Float64Array = Float64Array.from({ length: size }, (_, row) => {
    const own: number = matrix[row * size + row];
    return own > 0 ? 1 / Math.sqrt(own) : 0;
  });
  const left: Float64Array = matrix.map(
    (value, at) => value * scale[Math.floor(at / size)] * scale[at % size],
  );
  const right: Float64Array = rights.map(
    (value, at) => value * (scale[Math.floor(at / count)] || 1),
  );
  const terms: Float64Array = right.map(Math.abs);
  const by: number[] = new Array<number>(size).fill(-1);
  const share: Float64Array = new Float64Array(size);
  const rows: number[] = [];
  const columns: number[] = [];
  const openRows: Set<number> = new Set(scale.keys());
  const openColumns: Set<number> = new Set(scale.keys());
  for (;;) {
    let best: number = DEPENDS;
    let row: number = -1;
    let column: number = -1;
    for (const i of openRows)
      for (const j of openColumns) {
        const pivot: number = Math.abs(left[i * size + j]);
        if (pivot <= best) continue;
        best = pivot;
        row = i;
        column = j;
      }
    if (row < 0) break;
    openRows.delete(row);
    openColumns.delete(column);
    if (pivotedOut) {
      pivotedOut[row] = 1;
      pivotedOut[column] = 1;
    }
    rows.push(row);
    columns.push(column);
    for (const i of openRows) {
      const factor: number = left[i * size +
        column] /
        left[row * size +
        column];
      // This column has left the pivot search. Retain the multiplier
      // for projections requested after conflict resolution.
      if (pivotedOut) left[i * size + column] = factor;
      if (factor === 0) continue;
      for (const j of openColumns)
        left[i * size +
        j] -=
        factor * left[row * size +
        j];
      for (let k: number = 0; k < count; ++k) {
        const term: number = factor * right[row * count + k];
        right[i * count + k] -= term;
        terms[i * count + k] = Math.max(terms[i * count + k], Math.abs(term));
      }
      if (Math.abs(factor) <= share[i]) continue;
      share[i] = Math.abs(factor);
      by[i] = row;
    }
  }

  function substitute(values: Float64Array, width: number): Float64Array {
    const answer = new Float64Array(size * width);
    for (let at = rows.length - 1; at >= 0; --at) {
      const row = rows[at]!;
      const column = columns[at]!;
      for (let k = 0; k < width; ++k) {
        let value = values[row * width + k]!;
        for (let later = at + 1; later < rows.length; ++later) {
          const next = columns[later]!;
          value -= left[row * size + next]! * answer[next * width + k]!;
        }
        answer[column * width + k] = value / left[row * size + column]!;
      }
    }
    for (let i = 0; i < answer.length; ++i)
      answer[i] *= scale[Math.floor(i / width)]!;
    return answer;
  }
  function solveMore(values: Float64Array, width: number): Float64Array {
    // A spare row never contributes to a pivot. Only replay the rows
    // that survived the conflict pass, in the original arithmetic order.
    for (let at = 0; at < rows.length; ++at) {
      const row = rows[at]!;
      for (let k = 0; k < width; ++k)
        values[row * width + k] *= scale[row]! || 1;
      for (let prior = 0; prior < at; ++prior) {
        const factor = left[row * size + columns[prior]!]!;
        if (factor === 0) continue;
        for (let k = 0; k < width; ++k)
          values[row * width + k] -= factor * values[rows[prior]! * width + k]!;
      }
    }
    return substitute(values, width);
  }
  return {
    solution: substitute(right, count),
    ...(pivotedOut && { solveMore }),
    spare: [...openRows].map((row) => ({
      row,
      by: by[row],
      rest: right.slice(row * count, (row + 1) * count).map(
        (value) => value / (scale[row] || 1),
      ),
      scale: terms.slice(row * count, (row + 1) * count).map(
        (value) => value / (scale[row] || 1),
      ),
    })),
  };
}
