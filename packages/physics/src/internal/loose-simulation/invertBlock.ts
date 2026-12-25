/**
 * Turn a small square block into its inverse, with the greatest pivot of each column.
 *
 * @param at First number of the block, which stands row by row.
 * @param scratch Optional caller-owned scratch buffer of length >= 2 * size * size.
 * @returns Whether it has an inverse. Else the block holds nothing of use.
 */
export function invertBlock(
  values: Float64Array,
  at: number,
  size: number,
  scratch?: Float64Array,
): boolean {
  if (size === 1) {
    const v: number = values[at]!;
    if (!(Math.abs(v) > 0)) return false;
    values[at] = 1 / v;
    return true;
  }
  if (size === 3) {
    const a00: number = values[at]!;
    const a01: number = values[at + 1]!;
    const a02: number = values[at + 2]!;
    const a10: number = values[at + 3]!;
    const a11: number = values[at + 4]!;
    const a12: number = values[at + 5]!;
    const a20: number = values[at + 6]!;
    const a21: number = values[at + 7]!;
    const a22: number = values[at + 8]!;
    const c00: number = a11 * a22 - a12 * a21;
    const c01: number = a12 * a20 - a10 * a22;
    const c02: number = a10 * a21 - a11 * a20;
    const det: number = a00 * c00 + a01 * c01 + a02 * c02;
    if (!(Math.abs(det) > 0) || !Number.isFinite(det)) return false;
    const inv: number = 1 / det;
    values[at] = c00 * inv;
    values[at + 1] = (a02 * a21 - a01 * a22) * inv;
    values[at + 2] = (a01 * a12 - a02 * a11) * inv;
    values[at + 3] = c01 * inv;
    values[at + 4] = (a00 * a22 - a02 * a20) * inv;
    values[at + 5] = (a02 * a10 - a00 * a12) * inv;
    values[at + 6] = c02 * inv;
    values[at + 7] = (a01 * a20 - a00 * a21) * inv;
    values[at + 8] = (a00 * a11 - a01 * a10) * inv;
    return true;
  }
  const wide: number = 2 * size;
  const need: number = size * wide;
  const rows: Float64Array =
    scratch && scratch.length >= need ? scratch : new Float64Array(need);
  for (let row: number = 0; row < size; ++row) {
    const dst: number = wide * row;
    const src: number = at + size * row;
    for (let column: number = 0; column < size; ++column) {
      rows[dst + column] = values[src + column]!;
      rows[dst + size + column] = column === row ? 1 : 0;
    }
  }
  for (let pivot: number = 0; pivot < size; ++pivot) {
    let best: number = pivot;
    let bestAbs: number = Math.abs(rows[wide * pivot + pivot]!);
    for (let row: number = pivot + 1; row < size; ++row) {
      const cand: number = Math.abs(rows[wide * row + pivot]!);
      if (cand > bestAbs) {
        bestAbs = cand;
        best = row;
      }
    }
    const head: number = rows[wide * best + pivot]!;
    if (!(bestAbs > 0)) return false;
    const invHead: number = 1 / head;
    const pivRow: number = wide * pivot;
    const bestRow: number = wide * best;
    if (best !== pivot) {
      for (let column: number = 0; column < wide; ++column) {
        const kept: number = rows[pivRow + column]!;
        rows[pivRow + column] = rows[bestRow + column]! * invHead;
        rows[bestRow + column] = kept;
      }
    } else {
      for (let column: number = 0; column < wide; ++column)
        rows[pivRow + column]! *= invHead;
    }
    for (let row: number = 0; row < size; ++row) {
      if (row === pivot) continue;
      const curRow: number = wide * row;
      const share: number = rows[curRow + pivot]!;
      if (share === 0) continue;
      for (let column: number = 0; column < wide; ++column)
        rows[curRow + column]! -= share * rows[pivRow + column]!;
    }
  }
  for (let row: number = 0; row < size; ++row) {
    const src: number = wide * row + size;
    const dst: number = at + size * row;
    for (let column: number = 0; column < size; ++column)
      values[dst + column] = rows[src + column]!;
  }
  return true;
}
