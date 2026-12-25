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
    if (!(Math.abs(v) > 0) || !Number.isFinite(v)) return false;
    const inv: number = 1 / v;
    if (!Number.isFinite(inv)) return false;
    values[at] = inv;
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
    const maxAbs: number = Math.max(
      Math.abs(a00),
      Math.abs(a01),
      Math.abs(a02),
      Math.abs(a10),
      Math.abs(a11),
      Math.abs(a12),
      Math.abs(a20),
      Math.abs(a21),
      Math.abs(a22),
    );
    if (!(maxAbs > 0) || !Number.isFinite(maxAbs)) return false;
    // Scale entries to O(1) before computing cofactors to avoid det underflow/overflow;
    // fall back to partial-pivoted elimination whenever the scaled determinant is ill-conditioned.
    const scale: number = 1 / maxAbs;
    const s00: number = a00 * scale;
    const s01: number = a01 * scale;
    const s02: number = a02 * scale;
    const s10: number = a10 * scale;
    const s11: number = a11 * scale;
    const s12: number = a12 * scale;
    const s20: number = a20 * scale;
    const s21: number = a21 * scale;
    const s22: number = a22 * scale;
    const c00: number = s11 * s22 - s12 * s21;
    const c01: number = s12 * s20 - s10 * s22;
    const c02: number = s10 * s21 - s11 * s20;
    const sDet: number = s00 * c00 + s01 * c01 + s02 * c02;
    if (Math.abs(sDet) > 1e-12 && Number.isFinite(sDet)) {
      const inv: number = scale / sDet;
      if (Number.isFinite(inv)) {
        const o0: number = c00 * inv;
        const o1: number = (s02 * s21 - s01 * s22) * inv;
        const o2: number = (s01 * s12 - s02 * s11) * inv;
        const o3: number = c01 * inv;
        const o4: number = (s00 * s22 - s02 * s20) * inv;
        const o5: number = (s02 * s10 - s00 * s12) * inv;
        const o6: number = c02 * inv;
        const o7: number = (s01 * s20 - s00 * s21) * inv;
        const o8: number = (s00 * s11 - s01 * s10) * inv;
        if (
          Number.isFinite(o0) &&
          Number.isFinite(o1) &&
          Number.isFinite(o2) &&
          Number.isFinite(o3) &&
          Number.isFinite(o4) &&
          Number.isFinite(o5) &&
          Number.isFinite(o6) &&
          Number.isFinite(o7) &&
          Number.isFinite(o8)
        ) {
          values[at] = o0;
          values[at + 1] = o1;
          values[at + 2] = o2;
          values[at + 3] = o3;
          values[at + 4] = o4;
          values[at + 5] = o5;
          values[at + 6] = o6;
          values[at + 7] = o7;
          values[at + 8] = o8;
          return true;
        }
      }
      // Fall through to partial-pivoted elimination on non-finite cofactor scaling.
    }
  }
  const wide: number = 2 * size;
  const need: number = size * wide;
  const rows: Float64Array =
    scratch && scratch.length >= need ? scratch : new Float64Array(need);
  // Row-equilibrate A = D * A_eq so every row starts with max-abs 1; then A^{-1} = A_eq^{-1} * D^{-1}.
  // This preserves badly scaled nonsingular blocks (e.g. diag(1, 1, 2^-41), 2^±500 * I) while
  // reliably rejecting numerically rank-deficient / duplicate-row blocks whose residual pivot is O(eps).
  const invScale: Float64Array = new Float64Array(size);
  for (let row: number = 0; row < size; ++row) {
    const src: number = at + size * row;
    let rowMax: number = 0;
    for (let column: number = 0; column < size; ++column) {
      const v: number = values[src + column]!;
      if (!Number.isFinite(v)) return false;
      const absV: number = Math.abs(v);
      if (absV > rowMax) rowMax = absV;
    }
    if (!(rowMax > 0)) return false;
    const scale: number = 1 / rowMax;
    if (!Number.isFinite(scale)) return false;
    invScale[row] = scale;
    const dst: number = wide * row;
    for (let column: number = 0; column < size; ++column) {
      rows[dst + column] = values[src + column]! * scale;
      rows[dst + size + column] = column === row ? 1 : 0;
    }
  }
  const minPivot: number = size * 16 * Number.EPSILON;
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
    if (!(bestAbs > minPivot) || !Number.isFinite(bestAbs)) return false;
    const invHead: number = 1 / head;
    if (!Number.isFinite(invHead)) return false;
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
    for (let column: number = 0; column < size; ++column) {
      const out: number = rows[src + column]! * invScale[column]!;
      if (!Number.isFinite(out)) return false;
      values[dst + column] = out;
    }
  }
  return true;
}
