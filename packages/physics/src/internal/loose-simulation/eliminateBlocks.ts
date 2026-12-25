import type { IElimination } from "./IElimination";
import { invertBlock } from "./invertBlock";

/**
 * Solve a sparse system of blocks in a prepared order.
 *
 * It need not be symmetric, because friction makes it lopsided.
 *
 * @param values The blocks. They are used up.
 * @param right The right side, which becomes the solution.
 * @param scratch Optional caller-owned scratch buffer of length >= maxBlock.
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
    later,
    offsets,
    diagOffsets,
    laterStarts,
    laterNodes,
    laterSide,
    laterTop,
    schurDest,
    maxBlock,
  } = elimination;
  const needed: number =
    maxBlock ?? sizes.reduce((most, size) => Math.max(most, size * size), 1);
  const share: Float64Array =
    scratch && scratch.length >= needed ? scratch : new Float64Array(needed);

  if (
    diagOffsets &&
    laterStarts &&
    laterNodes &&
    laterSide &&
    laterTop &&
    schurDest
  ) {
    let schurCursor: number = 0;
    for (let turn: number = 0; turn < order.length; ++turn) {
      const node: number = order[turn]!;
      const size: number = sizes[node]!;
      const nodeStart: number = starts[node]!;
      const own: number = diagOffsets[node]!;
      if (!invertBlock(values, own, size)) return false;
      const lBegin: number = laterStarts[node]!;
      const lEnd: number = laterStarts[node + 1]!;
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
        for (let a: number = 0; a < size; ++a) {
          const topOff: number = top + wide * a;
          let acc: number = right[from + a]!;
          for (let b: number = 0; b < wide; ++b)
            acc -= values[topOff + b]! * right[colStart + b]!;
          right[from + a] = acc;
        }
      }
      const own: number = diagOffsets[node]!;
      for (let a: number = 0; a < size; ++a) {
        const ownOff: number = own + size * a;
        let acc: number = 0;
        for (let b: number = 0; b < size; ++b)
          acc += values[ownOff + b]! * right[from + b]!;
        share[a] = acc;
      }
      for (let a: number = 0; a < size; ++a) right[from + a] = share[a]!;
    }
    return true;
  }

  const nodes: number = sizes.length;
  for (const node of order) {
    const size: number = sizes[node]!;
    const own: number = offsets.get(node * nodes + node)!;
    if (!invertBlock(values, own, size)) return false;
    for (const row of later[node]!) {
      const tall: number = sizes[row]!;
      const side: number = offsets.get(row * nodes + node)!;
      for (let a: number = 0; a < tall; ++a)
        for (let b: number = 0; b < size; ++b) {
          let sum: number = 0;
          for (let c: number = 0; c < size; ++c)
            sum += values[side + size * a + c]! * values[own + size * c + b]!;
          share[size * a + b] = sum;
        }
      for (let a: number = 0; a < tall; ++a)
        for (let b: number = 0; b < size; ++b)
          right[starts[row]! + a]! -= share[size * a + b]! * right[starts[node]! + b]!;
      for (const column of later[node]!) {
        const wide: number = sizes[column]!;
        const top: number = offsets.get(node * nodes + column)!;
        const to: number = offsets.get(row * nodes + column)!;
        for (let a: number = 0; a < tall; ++a)
          for (let b: number = 0; b < wide; ++b)
            for (let c: number = 0; c < size; ++c)
              values[to + wide * a + b]! -= share[size * a + c]! * values[top + wide * c + b]!;
      }
    }
  }
  for (let turn: number = order.length - 1; turn >= 0; --turn) {
    const node: number = order[turn]!;
    const size: number = sizes[node]!;
    const from: number = starts[node]!;
    for (const column of later[node]!) {
      const wide: number = sizes[column]!;
      const top: number = offsets.get(node * nodes + column)!;
      for (let a: number = 0; a < size; ++a)
        for (let b: number = 0; b < wide; ++b)
          right[from + a]! -= values[top + wide * a + b]! * right[starts[column]! + b]!;
    }
    const own: number = offsets.get(node * nodes + node)!;
    for (let a: number = 0; a < size; ++a) {
      share[a] = 0;
      for (let b: number = 0; b < size; ++b)
        share[a]! += values[own + size * a + b]! * right[from + b]!;
    }
    for (let a: number = 0; a < size; ++a) right[from + a] = share[a]!;
  }
  return true;
}
