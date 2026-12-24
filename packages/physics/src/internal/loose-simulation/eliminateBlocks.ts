import type { IElimination } from "./IElimination";
import { invertBlock } from "./invertBlock";

/**
 * Solve a sparse system of blocks in a prepared order.
 *
 * It need not be symmetric, because friction makes it lopsided.
 *
 * @param values The blocks. They are used up.
 * @param right The right side, which becomes the solution.
 * @returns Whether every pivot has an inverse. Else the system has no single answer.
 */
export function eliminateBlocks(
  { sizes, starts, order, later, offsets }: IElimination,
  values: Float64Array,
  right: Float64Array,
): boolean {
  const nodes: number = sizes.length;
  const share: Float64Array = new Float64Array(
    sizes.reduce((most, size) => Math.max(most, size * size), 1),
  );
  for (const node of order) {
    const size: number = sizes[node];
    const own: number = offsets.get(node * nodes + node)!;
    if (!invertBlock(values, own, size)) return false;
    for (const row of later[node]) {
      const tall: number = sizes[row];
      const side: number = offsets.get(row * nodes + node)!;
      for (let a: number = 0; a < tall; ++a)
        for (let b: number = 0; b < size; ++b) {
          let sum: number = 0;
          for (let c: number = 0; c < size; ++c)
            sum += values[side +
            size * a +
            c] * values[own +
            size * c +
            b];
          share[size * a + b] = sum;
        }
      for (let a: number = 0; a < tall; ++a)
        for (let b: number = 0; b < size; ++b)
          right[starts[row] +
          a] -= share[size * a +
          b] * right[starts[node] +
          b];
      for (const column of later[node]) {
        const wide: number = sizes[column];
        const top: number = offsets.get(node * nodes + column)!;
        const to: number = offsets.get(row * nodes + column)!;
        for (let a: number = 0; a < tall; ++a)
          for (let b: number = 0; b < wide; ++b)
            for (let c: number = 0; c < size; ++c)
              values[to +
              wide * a +
              b] -= share[size * a +
              c] * values[top +
              wide * c +
              b];
      }
    }
  }
  for (let turn: number = order.length - 1; turn >= 0; --turn) {
    const node: number = order[turn];
    const size: number = sizes[node];
    const from: number = starts[node];
    for (const column of later[node]) {
      const wide: number = sizes[column];
      const top: number = offsets.get(node * nodes + column)!;
      for (let a: number = 0; a < size; ++a)
        for (let b: number = 0; b < wide; ++b)
          right[from +
          a] -= values[top +
          wide * a +
          b] * right[starts[column] +
          b];
    }
    const own: number = offsets.get(node * nodes + node)!;
    for (let a: number = 0; a < size; ++a) {
      share[a] = 0;
      for (let b: number = 0; b < size; ++b)
        share[a] += values[own +
        size * a +
        b] * right[from +
        b];
    }
    for (let a: number = 0; a < size; ++a) right[from + a] = share[a];
  }
  return true;
}
