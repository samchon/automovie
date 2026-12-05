import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/**
 * Prepare factor-only entry positions for rows not already column-ordered.
 *
 * Sorting by column, then original CSR position, keeps duplicate coefficients
 * in order. Each upper K(i,j) cell still sees its a-at-i then b-at-j
 * sequence; writes to other cells commute. ADMM and residual products keep
 * reading the original CSR. `start` holds m+1 offsets, and `ordered` is one
 * per row whose columns are nondecreasing. Returns undefined when every row
 * already has the factor order.
 */
export function prepareHumanQuadraticFactorOrder(
  start: Int32Array,
  cols: Int32Array,
  ordered: Uint8Array,
): IHumanQuadraticBandScaled["factorOrder"] {
  let size: number = 0;
  for (let r: number = 0; r < ordered.length; ++r)
    if (ordered[r] === 0) size += start[r + 1]! - start[r]!;
  if (size === 0) return undefined;
  const offsets: Int32Array = new Int32Array(ordered.length + 1);
  const entries: Int32Array = new Int32Array(size);
  let cursor: number = 0;
  for (let r: number = 0; r < ordered.length; ++r) {
    offsets[r] = cursor;
    if (ordered[r] !== 0) continue;
    const first: number = cursor;
    const end: number = start[r + 1]!;
    for (let a: number = start[r]!; a < end; ++a) entries[cursor++] = a;
    entries
      .subarray(first, cursor)
      .sort((a: number, b: number): number => cols[a]! - cols[b]! || a - b);
  }
  offsets[ordered.length] = cursor;
  return { start: offsets, entries };
}
