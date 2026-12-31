import type { IElimination } from "./IElimination";
import { invertBlock } from "./invertBlock";

/**
 * Solve a sparse system of blocks in a prepared order.
 *
 * It need not be symmetric, because friction makes it lopsided.
 *
 * @param values The blocks. They are used up.
 * @param right The right side, which becomes the solution.
 * @param scratch Caller storage for one pivot and its block products, reused in every round.
 * @returns Whether every pivot has an inverse. Else the system has no single answer.
 */
export function eliminateBlocks(
  elimination: IElimination,
  values: Float64Array,
  right: Float64Array,
  scratch?: Float64Array,
): boolean {
  const {
    sizes,
    starts,
    order,
    diagOffsets,
    laterStarts,
    laterNodes,
    laterSide,
    laterTop,
    schurDest,
    maxBlock,
  } = elimination;
  // Inversion finishes before the first block product. The next pivot
  // discards that product, so the two uses can occupy the same memory.
  const needed: number = 3 * maxBlock + 2 * Math.sqrt(maxBlock);
  const share: Float64Array =
    scratch && scratch.length >= needed ? scratch : new Float64Array(needed);

  let schurCursor: number = 0;
  for (let turn: number = 0; turn < order.length; ++turn) {
    const node: number = order[turn]!;
    const size: number = sizes[node]!;
    const nodeStart: number = starts[node]!;
    const own: number = diagOffsets[node]!;
    const lBegin: number = laterStarts[node]!;
    const lEnd: number = laterStarts[node + 1]!;
    if (size === 1) {
      const v: number = values[own]!;
      if (v === 0) return false;
      const d0: number = 1 / v;
      if (Math.abs(d0) === Infinity || d0 === 0) return false;
      if (Math.abs(v * d0 - 1) > 3 * Number.EPSILON) return false;
      values[own] = d0;
      const r0: number = right[nodeStart]!;
      for (let ri: number = lBegin; ri < lEnd; ++ri) {
        const row: number = laterNodes[ri]!;
        const tall: number = sizes[row]!;
        const rowStart: number = starts[row]!;
        const side: number = laterSide[ri]!;
        for (let a: number = 0; a < tall; ++a) {
          const sh: number = values[side + a]! * d0;
          share[a] = sh;
          right[rowStart + a]! -= sh * r0;
        }
        for (let ci: number = lBegin; ci < lEnd; ++ci) {
          const column: number = laterNodes[ci]!;
          const wide: number = sizes[column]!;
          const top: number = laterTop[ci]!;
          const to: number = schurDest[schurCursor++]!;
          if (wide === 3) {
            const t0: number = values[top]!;
            const t1: number = values[top + 1]!;
            const t2: number = values[top + 2]!;
            for (let a: number = 0; a < tall; ++a) {
              const sh: number = share[a]!;
              if (sh === 0) continue;
              const toOff: number = to + 3 * a;
              values[toOff]! -= sh * t0;
              values[toOff + 1]! -= sh * t1;
              values[toOff + 2]! -= sh * t2;
            }
          } else if (wide === 1) {
            const t0: number = values[top]!;
            for (let a: number = 0; a < tall; ++a) {
              const sh: number = share[a]!;
              if (sh === 0) continue;
              values[to + a]! -= sh * t0;
            }
          } else {
            for (let a: number = 0; a < tall; ++a) {
              const sh: number = share[a]!;
              if (sh === 0) continue;
              const toOff: number = to + wide * a;
              for (let b: number = 0; b < wide; ++b)
                values[toOff + b]! -= sh * values[top + b]!;
            }
          }
        }
      }
      continue;
    }
    if (!invertBlock(values, own, size, share)) return false;
    if (size === 3) {
      const d00: number = values[own]!;
      const d01: number = values[own + 1]!;
      const d02: number = values[own + 2]!;
      const d10: number = values[own + 3]!;
      const d11: number = values[own + 4]!;
      const d12: number = values[own + 5]!;
      const d20: number = values[own + 6]!;
      const d21: number = values[own + 7]!;
      const d22: number = values[own + 8]!;
      const r0: number = right[nodeStart]!;
      const r1: number = right[nodeStart + 1]!;
      const r2: number = right[nodeStart + 2]!;
      for (let ri: number = lBegin; ri < lEnd; ++ri) {
        const row: number = laterNodes[ri]!;
        const tall: number = sizes[row]!;
        const rowStart: number = starts[row]!;
        const side: number = laterSide[ri]!;
        for (let a: number = 0; a < tall; ++a) {
          const ro: number = side + 3 * a;
          const s0: number = values[ro]!;
          const s1: number = values[ro + 1]!;
          const s2: number = values[ro + 2]!;
          const sh0: number = s0 * d00 + s1 * d10 + s2 * d20;
          const sh1: number = s0 * d01 + s1 * d11 + s2 * d21;
          const sh2: number = s0 * d02 + s1 * d12 + s2 * d22;
          const so: number = 3 * a;
          share[so] = sh0;
          share[so + 1] = sh1;
          share[so + 2] = sh2;
          right[rowStart + a]! -= sh0 * r0 + sh1 * r1 + sh2 * r2;
        }
        for (let ci: number = lBegin; ci < lEnd; ++ci) {
          const column: number = laterNodes[ci]!;
          const wide: number = sizes[column]!;
          const top: number = laterTop[ci]!;
          const to: number = schurDest[schurCursor++]!;
          if (wide === 3) {
            const t00: number = values[top]!;
            const t01: number = values[top + 1]!;
            const t02: number = values[top + 2]!;
            const t10: number = values[top + 3]!;
            const t11: number = values[top + 4]!;
            const t12: number = values[top + 5]!;
            const t20: number = values[top + 6]!;
            const t21: number = values[top + 7]!;
            const t22: number = values[top + 8]!;
            for (let a: number = 0; a < tall; ++a) {
              const so: number = 3 * a;
              const sh0: number = share[so]!;
              const sh1: number = share[so + 1]!;
              const sh2: number = share[so + 2]!;
              const toOff: number = to + 3 * a;
              values[toOff]! -= sh0 * t00 + sh1 * t10 + sh2 * t20;
              values[toOff + 1]! -= sh0 * t01 + sh1 * t11 + sh2 * t21;
              values[toOff + 2]! -= sh0 * t02 + sh1 * t12 + sh2 * t22;
            }
          } else if (wide === 1) {
            const t0: number = values[top]!;
            const t1: number = values[top + 1]!;
            const t2: number = values[top + 2]!;
            if (tall === 1) {
              values[to]! -= share[0]! * t0 + share[1]! * t1 + share[2]! * t2;
            } else {
              for (let a: number = 0; a < tall; ++a) {
                const so: number = 3 * a;
                values[to + a]! -=
                  share[so]! * t0 +
                  share[so + 1]! * t1 +
                  share[so + 2]! * t2;
              }
            }
          } else {
            for (let a: number = 0; a < tall; ++a) {
              const so: number = 3 * a;
              const sh0: number = share[so]!;
              const sh1: number = share[so + 1]!;
              const sh2: number = share[so + 2]!;
              const toOff: number = to + wide * a;
              const top1: number = top + wide;
              const top2: number = top + 2 * wide;
              for (let b: number = 0; b < wide; ++b)
                values[toOff + b]! -=
                  sh0 * values[top + b]! +
                  sh1 * values[top1 + b]! +
                  sh2 * values[top2 + b]!;
            }
          }
        }
      }
      continue;
    }
    if (size === 6) {
      const r0: number = right[nodeStart]!;
      const r1: number = right[nodeStart + 1]!;
      const r2: number = right[nodeStart + 2]!;
      const r3: number = right[nodeStart + 3]!;
      const r4: number = right[nodeStart + 4]!;
      const r5: number = right[nodeStart + 5]!;
      for (let ri: number = lBegin; ri < lEnd; ++ri) {
        const row: number = laterNodes[ri]!;
        const tall: number = sizes[row]!;
        const rowStart: number = starts[row]!;
        const side: number = laterSide[ri]!;
        for (let a: number = 0; a < tall; ++a) {
          const ro: number = side + 6 * a;
          const s0: number = values[ro]!;
          const s1: number = values[ro + 1]!;
          const s2: number = values[ro + 2]!;
          const s3: number = values[ro + 3]!;
          const s4: number = values[ro + 4]!;
          const s5: number = values[ro + 5]!;
          const so: number = 6 * a;
          const sh0: number = s0 * values[own]! +
            s1 * values[own +
            6]! +
            s2 * values[own +
            12]! +
            s3 * values[own +
            18]! +
            s4 * values[own +
            24]! +
            s5 * values[own +
            30]!;
          const sh1: number = s0 * values[own +
            1]! +
            s1 * values[own +
            7]! +
            s2 * values[own +
            13]! +
            s3 * values[own +
            19]! +
            s4 * values[own +
            25]! +
            s5 * values[own +
            31]!;
          const sh2: number = s0 * values[own +
            2]! +
            s1 * values[own +
            8]! +
            s2 * values[own +
            14]! +
            s3 * values[own +
            20]! +
            s4 * values[own +
            26]! +
            s5 * values[own +
            32]!;
          const sh3: number = s0 * values[own +
            3]! +
            s1 * values[own +
            9]! +
            s2 * values[own +
            15]! +
            s3 * values[own +
            21]! +
            s4 * values[own +
            27]! +
            s5 * values[own +
            33]!;
          const sh4: number = s0 * values[own +
            4]! +
            s1 * values[own +
            10]! +
            s2 * values[own +
            16]! +
            s3 * values[own +
            22]! +
            s4 * values[own +
            28]! +
            s5 * values[own +
            34]!;
          const sh5: number = s0 * values[own +
            5]! +
            s1 * values[own +
            11]! +
            s2 * values[own +
            17]! +
            s3 * values[own +
            23]! +
            s4 * values[own +
            29]! +
            s5 * values[own +
            35]!;
          share[so] = sh0;
          share[so + 1] = sh1;
          share[so + 2] = sh2;
          share[so + 3] = sh3;
          share[so + 4] = sh4;
          share[so + 5] = sh5;
          right[rowStart + a]! -=
            sh0 * r0 + sh1 * r1 + sh2 * r2 + sh3 * r3 + sh4 * r4 + sh5 * r5;
        }
        for (let ci: number = lBegin; ci < lEnd; ++ci) {
          const column: number = laterNodes[ci]!;
          const wide: number = sizes[column]!;
          const top: number = laterTop[ci]!;
          const to: number = schurDest[schurCursor++]!;
          const top1: number = top + wide;
          const top2: number = top + 2 * wide;
          const top3: number = top + 3 * wide;
          const top4: number = top + 4 * wide;
          const top5: number = top + 5 * wide;
          for (let a: number = 0; a < tall; ++a) {
            const so: number = 6 * a;
            const sh0: number = share[so]!;
            const sh1: number = share[so + 1]!;
            const sh2: number = share[so + 2]!;
            const sh3: number = share[so + 3]!;
            const sh4: number = share[so + 4]!;
            const sh5: number = share[so + 5]!;
            const toOff: number = to + wide * a;
            for (let b: number = 0; b < wide; ++b)
              values[toOff + b]! -=
                sh0 * values[top + b]! +
                sh1 * values[top1 + b]! +
                sh2 * values[top2 + b]! +
                sh3 * values[top3 + b]! +
                sh4 * values[top4 + b]! +
                sh5 * values[top5 + b]!;
          }
        }
      }
      continue;
    }
    for (let ri: number = lBegin; ri < lEnd; ++ri) {
      const row: number = laterNodes[ri]!;
      const tall: number = sizes[row]!;
      const rowStart: number = starts[row]!;
      const side: number = laterSide[ri]!;
      for (let a: number = 0; a < tall; ++a) {
        const rowOff: number = side + size * a;
        const shareOff: number = size * a;
        for (let b: number = 0; b < size; ++b) {
          let sum: number = 0;
          for (let c: number = 0; c < size; ++c)
            sum += values[rowOff + c]! * values[own + size * c + b]!;
          share[shareOff + b] = sum;
        }
      }
      for (let a: number = 0; a < tall; ++a) {
        const shareOff: number = size * a;
        let acc: number = right[rowStart + a]!;
        for (let b: number = 0; b < size; ++b)
          acc -= share[shareOff + b]! * right[nodeStart + b]!;
        right[rowStart + a] = acc;
      }
      for (let ci: number = lBegin; ci < lEnd; ++ci) {
        const column: number = laterNodes[ci]!;
        const wide: number = sizes[column]!;
        const top: number = laterTop[ci]!;
        const to: number = schurDest[schurCursor++]!;
        for (let a: number = 0; a < tall; ++a) {
          const shareOff: number = size * a;
          const toOff: number = to + wide * a;
          for (let c: number = 0; c < size; ++c) {
            const sVal: number = share[shareOff + c]!;
            if (sVal === 0) continue;
            const topOff: number = top + wide * c;
            for (let b: number = 0; b < wide; ++b)
              values[toOff + b]! -= sVal * values[topOff + b]!;
          }
        }
      }
    }
  }
  for (let turn: number = order.length - 1; turn >= 0; --turn) {
    const node: number = order[turn]!;
    const size: number = sizes[node]!;
    const from: number = starts[node]!;
    const lBegin: number = laterStarts[node]!;
    const lEnd: number = laterStarts[node + 1]!;
    for (let ci: number = lBegin; ci < lEnd; ++ci) {
      const column: number = laterNodes[ci]!;
      const wide: number = sizes[column]!;
      const colStart: number = starts[column]!;
      const top: number = laterTop[ci]!;
      if (wide === 3) {
        const c0: number = right[colStart]!;
        const c1: number = right[colStart + 1]!;
        const c2: number = right[colStart + 2]!;
        if (size === 1) {
          right[from]! -= values[top]! * c0 + values[top + 1]! * c1 + values[top + 2]! * c2;
        } else {
          for (let a: number = 0; a < size; ++a) {
            const toOff: number = top + 3 * a;
            right[from + a]! -=
              values[toOff]! * c0 +
              values[toOff + 1]! * c1 +
              values[toOff + 2]! * c2;
          }
        }
      } else if (wide === 1) {
        const c0: number = right[colStart]!;
        if (size === 3) {
          right[from]! -= values[top]! * c0;
          right[from + 1]! -= values[top + 1]! * c0;
          right[from + 2]! -= values[top + 2]! * c0;
        } else {
          for (let a: number = 0; a < size; ++a)
            right[from + a]! -= values[top + a]! * c0;
        }
      } else {
        for (let a: number = 0; a < size; ++a) {
          const topOff: number = top + wide * a;
          let acc: number = right[from + a]!;
          for (let b: number = 0; b < wide; ++b)
            acc -= values[topOff + b]! * right[colStart + b]!;
          right[from + a] = acc;
        }
      }
    }
    const own: number = diagOffsets[node]!;
    if (size === 3) {
      const r0: number = right[from]!;
      const r1: number = right[from + 1]!;
      const r2: number = right[from + 2]!;
      right[from] =
        values[own]! * r0 + values[own +
        1]! * r1 + values[own +
        2]! * r2;
      right[from +
        1] =
        values[own +
        3]! * r0 + values[own +
        4]! * r1 + values[own +
        5]! * r2;
      right[from +
        2] =
        values[own +
        6]! * r0 + values[own +
        7]! * r1 + values[own +
        8]! * r2;
    } else if (size === 1) {
      right[from]! *= values[own]!;
    } else {
      for (let a: number = 0; a < size; ++a) {
        const ownOff: number = own + size * a;
        let acc: number = 0;
        for (let b: number = 0; b < size; ++b)
          acc += values[ownOff + b]! * right[from + b]!;
        share[a] = acc;
      }
      for (let a: number = 0; a < size; ++a) right[from + a] = share[a]!;
    }
  }
  return true;
}
