import type { IElimination } from "../loose-simulation/IElimination";
import { invertBlock } from "../loose-simulation/invertBlock";

/** Independent block elimination by row and column, without any packed traversal tables. */
export function solveByOffsets(
  { sizes, starts, order, later, offsets }: Pick<IElimination, "sizes" | "starts" | "order" | "later" | "offsets" | "numbers" | "unknowns" | "work">,
  values: Float64Array,
  right: Float64Array,
): boolean {
  const width = sizes.reduce((most, size) => Math.max(most, size), 1);
  const share = new Float64Array(width * width);
  const invScratch = new Float64Array(3 * width * width + 2 * width);
  const nodes: number = sizes.length;
  for (const node of order) {
    const size: number = sizes[node]!;
    const own: number = offsets.get(node * nodes + node)!;
    if (!invertBlock(values, own, size, invScratch)) return false;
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
