const P2: number = 4;
const M2: number = 0.25;
const P4: number = P2 * P2;
const M4: number = M2 * M2;
const P8: number = P4 * P4;
const M8: number = M4 * M4;
const P16: number = P8 * P8;
const M16: number = M8 * M8;
const P32: number = P16 * P16;
const M32: number = M16 * M16;
const P64: number = P32 * P32;
const M64: number = M32 * M32;
const P128: number = P64 * P64;
const M128: number = M64 * M64;
const P256: number = P128 * P128;
const M256: number = M128 * M128;
const P512: number = P256 * P256;
const M512: number = M256 * M256;

/**
 * Turn a small square block into its inverse, with the greatest pivot of each column.
 *
 * Uses exact power-of-two row and column equilibration followed by Gauss-Jordan elimination and a
 * normalized residual check in equilibrated coordinates so column-scaled nonsingular blocks are
 * preserved while rank-deficient blocks are rejected reliably.
 *
 * @param at First number of the block, which stands row by row.
 * @param scratch Optional caller-owned scratch buffer (length >= 3 * size * size + 2 * size avoids all heap allocations).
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
    if (v === 0) return false;
    const inv: number = 1 / v;
    // A subnormal pivot can overflow its reciprocal.
    if (Math.abs(inv) === Infinity || inv === 0) return false;
    // At the largest pivot half a subnormal unit in the reciprocal costs
    // two epsilons in the product, plus one for multiplication.
    if (Math.abs(v * inv - 1) <= 3 * Number.EPSILON) {
      values[at] = inv;
      return true;
    }
    return false;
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
    if (maxAbs === 0) return false;
    // Scale entries to O(1) before computing cofactors; fall back to two-sided equilibrated
    // elimination whenever the scaled determinant is ill-conditioned.
    const scale: number = 1 / maxAbs;
    // Reciprocal scaling can overflow when every coefficient is subnormal.
    if (scale === Infinity || scale === 0) return false;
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
    if (Math.abs(sDet) > 1e-9) {
      const inv: number = scale / sDet;
      // Scaling the cofactors can overflow the multiplier or an entry.
      if (Math.abs(inv) !== Infinity) {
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
          Math.abs(o0) !== Infinity &&
          Math.abs(o1) !== Infinity &&
          Math.abs(o2) !== Infinity &&
          Math.abs(o3) !== Infinity &&
          Math.abs(o4) !== Infinity &&
          Math.abs(o5) !== Infinity &&
          Math.abs(o6) !== Infinity &&
          Math.abs(o7) !== Infinity &&
          Math.abs(o8) !== Infinity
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
  const sq: number = size * size;
  const wide: number = 2 * size;
  const rowsLen: number = size * wide;
  const totalNeed: number = 3 * sq + 2 * size;
  const buf: Float64Array =
    scratch && scratch.length >= totalNeed
      ? scratch
      : new Float64Array(totalNeed);
  const origOff: number = rowsLen;
  const rowScaleOff: number = rowsLen + sq;
  const colScaleOff: number = rowScaleOff + size;

  // Step 1: exact power-of-two row equilibration A_1 = D_r * A.
  for (let row: number = 0; row < size; ++row) {
    const src: number = at + size * row;
    let rowMax: number = 0;
    for (let column: number = 0; column < size; ++column) {
      const v: number = values[src + column]!;
      const absV: number = Math.abs(v);
      rowMax = Math.max(rowMax, absV);
    }
    if (rowMax === 0) return false;
    const rScale: number = invPow2(rowMax);
    // The power of two used for equilibration can overflow.
    if (rScale === Infinity) return false;
    buf[rowScaleOff + row] = rScale;
    const dst: number = wide * row;
    for (let column: number = 0; column < size; ++column)
      buf[dst + column] = values[src + column]! * rScale;
  }

  // Step 2: exact power-of-two column equilibration A_eq = D_r * A * D_c.
  for (let column: number = 0; column < size; ++column) {
    let colMax: number = 0;
    for (let row: number = 0; row < size; ++row) {
      const absV: number = Math.abs(buf[wide * row + column]!);
      if (absV > colMax) colMax = absV;
    }
    if (colMax === 0) return false;
    const cScale: number = invPow2(colMax);
    // The power of two used for equilibration can overflow.
    if (cScale === Infinity) return false;
    buf[colScaleOff + column] = cScale;
  }
  for (let row: number = 0; row < size; ++row) {
    const dst: number = wide * row;
    const oRow: number = origOff + size * row;
    for (let column: number = 0; column < size; ++column) {
      const scaled: number = buf[dst + column]! * buf[colScaleOff + column]!;
      // The largest coefficient after column equilibration lies in [1, 2).
      if (Math.abs(scaled) >= 2) return false;
      buf[dst + column] = scaled;
      buf[oRow + column] = scaled;
      buf[dst + size + column] = column === row ? 1 : 0;
    }
  }

  // Step 3: Gauss-Jordan elimination with partial pivoting on A_eq.
  const minPivot: number = size * 16 * Number.EPSILON;
  for (let pivot: number = 0; pivot < size; ++pivot) {
    let best: number = pivot;
    let bestAbs: number = Math.abs(buf[wide * pivot + pivot]!);
    for (let row: number = pivot + 1; row < size; ++row) {
      const cand: number = Math.abs(buf[wide * row + pivot]!);
      if (cand > bestAbs) {
        bestAbs = cand;
        best = row;
      }
    }
    const head: number = buf[wide * best + pivot]!;
    if (bestAbs <= minPivot) return false;
    const invHead: number = 1 / head;
    const pivRow: number = wide * pivot;
    const bestRow: number = wide * best;
    if (best !== pivot) {
      for (let column: number = 0; column < wide; ++column) {
        const kept: number = buf[pivRow + column]!;
        buf[pivRow + column] = buf[bestRow + column]! * invHead;
        buf[bestRow + column] = kept;
      }
    } else {
      for (let column: number = 0; column < wide; ++column)
        buf[pivRow + column]! *= invHead;
    }
    for (let row: number = 0; row < size; ++row) {
      if (row === pivot) continue;
      const curRow: number = wide * row;
      const share: number = buf[curRow + pivot]!;
      if (share === 0) continue;
      for (let column: number = 0; column < wide; ++column)
        buf[curRow + column]! -= share * buf[pivRow + column]!;
    }
  }

  // Step 4: Verify both equilibrated product identities A_eq * X_eq ≈ I and X_eq * A_eq ≈ I.
  // Because D_r and D_c are exact powers of two, exact rank loss in A remains exact in A_eq.
  const maxResidual: number = 1e-4;
  for (let i: number = 0; i < size; ++i) {
    const oRow: number = origOff + size * i;
    const xRow: number = wide * i + size;
    for (let j: number = 0; j < size; ++j) {
      let ax: number = 0;
      let xa: number = 0;
      for (let k: number = 0; k < size; ++k) {
        ax += buf[oRow + k]! * buf[wide * k + size + j]!;
        xa += buf[xRow + k]! * buf[origOff + size * k + j]!;
      }
      const target: number = i === j ? 1 : 0;
      if (
        Math.abs(ax - target) <= maxResidual &&
        Math.abs(xa - target) <= maxResidual
      )
        continue;
      return false;
    }
  }

  // Step 5: Unscale A^{-1} = D_c * X_eq * D_r and write back to `values`.
  for (let row: number = 0; row < size; ++row) {
    const src: number = wide * row + size;
    const dst: number = at + size * row;
    const cScale: number = buf[colScaleOff + row]!;
    for (let column: number = 0; column < size; ++column) {
      const out: number = buf[src +
        column]! *
        cScale *
        buf[rowScaleOff +
        column]!;
      // Restoring the units can overflow the inverse.
      if (Math.abs(out) === Infinity) return false;
      values[dst + column] = out;
    }
  }
  return true;
}

/** Exact power-of-two multiplier `s` bringing positive finite `maxAbs` into `[1, 2)` without rounding bits. */
function invPow2(maxAbs: number): number {
  let s: number = 1;
  let v: number = maxAbs;
  if (v >= 2) {
    if (v >= P512) {
      v *= M512;
      s *= M512;
    }
    if (v >= P256) {
      v *= M256;
      s *= M256;
    }
    if (v >= P128) {
      v *= M128;
      s *= M128;
    }
    if (v >= P64) {
      v *= M64;
      s *= M64;
    }
    if (v >= P32) {
      v *= M32;
      s *= M32;
    }
    if (v >= P16) {
      v *= M16;
      s *= M16;
    }
    if (v >= P8) {
      v *= M8;
      s *= M8;
    }
    if (v >= P4) {
      v *= M4;
      s *= M4;
    }
    if (v >= P2) {
      v *= M2;
      s *= M2;
    }
    if (v >= 2) {
      v *= 0.5;
      s *= 0.5;
    }
  } else if (v < 1) {
    if (v < M512) {
      v *= P512;
      s *= P512;
    }
    if (v < M256) {
      v *= P256;
      s *= P256;
    }
    if (v < M128) {
      v *= P128;
      s *= P128;
    }
    if (v < M64) {
      v *= P64;
      s *= P64;
    }
    if (v < M32) {
      v *= P32;
      s *= P32;
    }
    if (v < M16) {
      v *= P16;
      s *= P16;
    }
    if (v < M8) {
      v *= P8;
      s *= P8;
    }
    if (v < M4) {
      v *= P4;
      s *= P4;
    }
    if (v < M2) {
      v *= P2;
      s *= P2;
    }
    if (v < 1) {
      v *= 2;
      s *= 2;
    }
  }
  return s;
}
